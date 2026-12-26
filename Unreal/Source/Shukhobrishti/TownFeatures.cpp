#include "TownMode.h"
#include "Engine/World.h"
#include "Engine/Engine.h"
#include "Engine/PostProcessVolume.h"
#include "Engine/ExponentialHeightFog.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Engine/StaticMeshActor.h"
#include "EngineUtils.h"
#include "Components/PointLightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ChaosVehicleMovementComponent.h"
#include "Misc/ConfigCacheIni.h"
#include "Engine/StaticMesh.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"

namespace
{
const TCHAR* Models[]={TEXT("GT   /   lagoon"),TEXT("V8   /   pearl"),TEXT("GT   /   vermilion"),TEXT("V8   /   midnight")};
const FLinearColor Finishes[]={{.016f,.286f,.327f},{.76f,.79f,.81f},{.66f,.041f,.018f},{.037f,.077f,.16f},{.48f,.39f,.27f},{.065f,.078f,.083f}};
const TCHAR* Tasks[]={TEXT("Collect mishti from Amrit Sudha"),TEXT("Pick up a packet of tea at Nitu"),TEXT("Collect milk from Spencer's"),TEXT("Brew chai at Jahangir Tea Stall"),TEXT("Deliver tea and sweets to J Gate")};
const TCHAR* Done[]={TEXT("Mishti packed"),TEXT("Tea leaves collected"),TEXT("Milk collected"),TEXT("Chai ready for delivery")};
}
void ATownMode::Settings(bool Save)
{
    if(bAudit||bRecord||bRoadCheck||bRouteCheck||!GConfig)return;
    const TCHAR* Section=TEXT("NewTown.LocalPlayer");
    auto Value=[&](const TCHAR* Name,int32& Setting,int Low,int High){
        if(Save)GConfig->SetInt(Section,Name,Setting,GGameUserSettingsIni);
        else {GConfig->GetInt(Section,Name,Setting,GGameUserSettingsIni);Setting=FMath::Clamp(Setting,Low,High);}
    };
    Value(TEXT("Brightness"),Brightness,-4,4);Value(TEXT("ShadowFill"),Fill,0,3);
    Value(TEXT("Follow"),Distance,0,2);Value(TEXT("Outfit"),Look,0,7);Value(TEXT("Garage"),Profile,0,3);
    int32 Quality=Economy,Marker=Guidance;
    Value(TEXT("Performance"),Quality,0,1);Value(TEXT("RouteMarker"),Marker,0,1);
    Economy=Quality!=0;Guidance=Marker!=0;
    if(Save){
        GConfig->SetFloat(Section,TEXT("BestOnRoad"),Record,GGameUserSettingsIni);
        GConfig->SetFloat(Section,TEXT("BestSprint"),BestSprint,GGameUserSettingsIni);
        GConfig->Flush(false,GGameUserSettingsIni);
    }else{
        GConfig->GetFloat(Section,TEXT("BestOnRoad"),Record,GGameUserSettingsIni);
        GConfig->GetFloat(Section,TEXT("BestSprint"),BestSprint,GGameUserSettingsIni);
    }
}
void ATownMode::PreparePlay()
{
    Settings(false);
    int32 Id=0;
    for(TActorIterator<AStaticMeshActor> It(GetWorld());It;++It){
        UStaticMeshComponent* Part=It->GetStaticMeshComponent();
        if(!Part||!Part->GetStaticMesh()||Part->GetStaticMesh()->GetName()!=TEXT("SM_GT"))continue;
        const int32 Slot=Part->GetMaterialIndex(TEXT("Burgundy"));
        if(Slot!=INDEX_NONE&&Enamel){
            auto* Paint=Part->CreateDynamicMaterialInstance(Slot,Enamel);
            if(Paint)Paint->SetVectorParameterValue(TEXT("Paint"),Finishes[Id++%6]);
        }
    }
    if(Motor&&CoupeBody&&WheelLeft&&WheelRight){
        TInlineComponentArray<UMeshComponent*> Parts(Motor.Get());
        for(auto* Part:Parts){
            if(Part->IsVisible()&&!Part->bHiddenInGame)StandardParts.Add(Part);
            UE_LOG(LogTemp,Display,TEXT("GARAGE piece %s visible %d hidden %d"),*Part->GetName(),Part->IsVisible(),bool(Part->bHiddenInGame));
        }
        const auto Make=[this](UStaticMesh* Mesh,FVector Offset){
            auto* Part=NewObject<UStaticMeshComponent>(Motor);
            Part->SetMobility(EComponentMobility::Movable);
            Part->SetStaticMesh(Mesh);
            Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Part->SetGenerateOverlapEvents(false);
            Part->SetupAttachment(Motor->GetRootComponent());
            Part->SetRelativeLocation(Offset);
            Part->RegisterComponent();
            return Part;
        };
        Shell=Make(CoupeBody,FVector(0,0,-16.6));
        for(double X:{148.5,-131.4})for(double Y:{-97.7,97.7})
            Wheels.Add(Make(Y<0?WheelLeft.Get():WheelRight.Get(),FVector(X,Y,21.8)));
    }
    Bounce=NewObject<UPointLightComponent>(Walker);
    Bounce->SetupAttachment(Walker->GetRootComponent());
    Bounce->SetMobility(EComponentMobility::Movable);
    Bounce->SetRelativeLocation(FVector(-115,8,114));
    Bounce->SetAttenuationRadius(267);
    Bounce->SetCastShadows(false);
    Bounce->SetLightColor(FLinearColor(.88,.94,1));
    Bounce->RegisterComponent();
    Appearance();Configure();
    UE_LOG(LogTemp,Display,TEXT("NEW TOWN garage %d wheels %d painted %d"),Shell!=nullptr,Wheels.Num(),Id);
}
void ATownMode::Appearance()
{
    if(!Motor||!Shell)return;
    const bool Custom=Profile%2==0;
    for(UMeshComponent* Base:StandardParts){
        Base->SetHiddenInGame(Custom,false);
        if(!Custom)for(int i=0;i<Base->GetNumMaterials();i++){
            UMaterialInterface* Current=Base->GetMaterial(i);
            FLinearColor Colour;
            if(!Current||!Current->GetVectorParameterValue(FMaterialParameterInfo(TEXT("Paint Tint")),Colour))continue;
            auto* Paint=Cast<UMaterialInstanceDynamic>(Current);
            if(!Paint)Paint=Base->CreateDynamicMaterialInstance(i);
            if(Paint)Paint->SetVectorParameterValue(TEXT("Paint Tint"),Finishes[Profile]);
        }
    }
    Shell->SetHiddenInGame(!Custom,false);
    Shell->SetVisibility(Custom);
    for(UStaticMeshComponent* Wheel:Wheels)Wheel->SetVisibility(Custom);
    const int32 Slot=Shell->GetMaterialIndex(TEXT("Burgundy"));
    if(Enamel&&Slot!=INDEX_NONE){
        UMaterialInstanceDynamic* Paint=Shell->CreateDynamicMaterialInstance(Slot,Enamel);
        if(Paint)Paint->SetVectorParameterValue(TEXT("Paint"),Finishes[Profile]);
    }
}
void ATownMode::Garage(int32 Dir)
{
    if(!Drive||Gate>=0||FMath::Abs(Drive->GetForwardSpeed())>100){Notice(TEXT("Park before changing cars"));return;}
    Profile=(Profile+4+Dir)%4;Appearance();Settings(true);Notice(Models[Profile]);
}
void ATownMode::Turning(float Dt,float Direction)
{
    if(!Drive||!Shell||!Shell->IsVisible())return;
    Spin=FMath::Fmod(Spin-FMath::RadiansToDegrees(Drive->GetForwardSpeed()*Dt/38.4f),360.f);
    Steering=FMath::FInterpTo(Steering,Direction*26.f,Dt,9.f);
    for(int32 i=0;i<Wheels.Num();++i){
        const float Yaw=i<2?Steering:0.f;
        Wheels[i]->SetRelativeRotation(FRotator(0,Yaw,0).Quaternion()*FRotator(Spin,0,0).Quaternion());
    }
}
void ATownMode::Configure()
{
    for(TActorIterator<APostProcessVolume> It(GetWorld());It;++It){
        auto& P=It->Settings;
        // Balanced exposure so sunlit concrete & shaded shopfronts both stay rich and readable.
        P.bOverride_AutoExposureBias=true;
        P.AutoExposureBias=(bDusk?.10f:.04f)+Brightness*.22f;
        P.bOverride_LocalExposureShadowContrastScale=true;
        P.LocalExposureShadowContrastScale=.94f-.11f*Fill;
        P.bOverride_LocalExposureHighlightContrastScale=true;
        P.LocalExposureHighlightContrastScale=.88f;
        P.bOverride_ColorGammaShadows=true;
        P.ColorGammaShadows=FVector4(1.01f,1.005f,1.0f,1.02f+.05f*Fill);
        P.bOverride_ColorContrast=true;
        P.ColorContrast=FVector4(1.045f,1.045f,1.045f,1.0f);
        P.bOverride_ColorGain=true;
        P.ColorGain=bDusk?FVector4(1.06f,.98f,.90f,1.0f):FVector4(1.025f,1.005f,.985f,1.0f);
        P.bOverride_ColorSaturation=true;
        P.ColorSaturation=FVector4(1,1,1,bDusk?1.08f:1.01f);
        // Subtle crisp filmic bloom so Spencer's fascia, streetlamps & shop lights glow without clipping stained wood.
        P.bOverride_BloomIntensity=true;
        P.BloomIntensity=bDusk?.56f:.32f;
        P.bOverride_BloomThreshold=true;
        P.BloomThreshold=1.15f;
        // Stronger contact ambient occlusion to ground characters, tyres, curbs & stalls.
        P.bOverride_AmbientOcclusionIntensity=true;
        P.AmbientOcclusionIntensity=.72f;
        P.bOverride_AmbientOcclusionRadius=true;
        P.AmbientOcclusionRadius=85.f;
        P.bOverride_VignetteIntensity=true;
        P.VignetteIntensity=.22f;
        // Explicit Lumen GI + Reflection quality lift.
        P.bOverride_DynamicGlobalIlluminationMethod=true;
        P.DynamicGlobalIlluminationMethod=EDynamicGlobalIlluminationMethod::Lumen;
        P.bOverride_ReflectionMethod=true;
        P.ReflectionMethod=EReflectionMethod::Lumen;
        P.bOverride_LumenSceneLightingQuality=true;
        P.LumenSceneLightingQuality=1.5f;
        P.bOverride_LumenReflectionQuality=true;
        P.LumenReflectionQuality=1.5f;
    }
    // Soften distant horizon cut-off with warm atmospheric Kolkata haze.
    for(TActorIterator<AExponentialHeightFog> It(GetWorld());It;++It){
        if(auto* Fog=It->GetComponent()){
            Fog->SetFogDensity(bDusk?.014f:.0095f);
            Fog->SetStartDistance(9500.f);
            Fog->SetFogInscatteringColor(bDusk?FLinearColor(.92f,.60f,.38f):FLinearColor(.68f,.79f,.92f));
            Fog->SetVolumetricFog(true);
        }
    }
    if(Bounce)Bounce->SetIntensity(Fill*.55f);
    if(Walker)if(auto* Arm=Walker->FindComponentByClass<USpringArmComponent>()){
        Arm->TargetArmLength=Distance==0?260.f:Distance==1?365.f:475.f;
        Arm->SocketOffset=FVector(0,52,39);
        Arm->bEnableCameraLag=true;
        Arm->CameraLagSpeed=14;
        Arm->CameraLagMaxDistance=40;
    }
    if(Motor){
        TInlineComponentArray<USpringArmComponent*> Arms(Motor.Get());
        for(auto* Arm:Arms)if(Arm->GetName().Contains(TEXT("Back"))||Arm->TargetArmLength>250){
            Arm->TargetArmLength=Distance==0?630.f:Distance==1?738.f:865.f;
            Arm->SocketOffset.Z=127;
            Arm->SetRelativeRotation(FRotator(-12.f,0,0));
        }
    }
    if(GEngine)GEngine->Exec(GetWorld(),Economy?TEXT("r.ScreenPercentage 75"):TEXT("r.ScreenPercentage 100"));
}
void ATownMode::ToggleMenu()
{
    auto* PC=GetWorld()->GetFirstPlayerController();
    Menu=!Menu;
    MapOpen=false;
    PC->bShowMouseCursor=Menu;
    PC->SetIgnoreMoveInput(Menu);
    PC->SetIgnoreLookInput(Menu);
    if(Menu){
        Option=0;
        PC->SetInputMode(FInputModeGameAndUI().SetHideCursorDuringCapture(false).SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock));
        if(Drive&&PC->GetPawn()==Motor){Drive->SetThrottleInput(0);Drive->SetBrakeInput(1);Drive->SetHandbrakeInput(true);}
        if(auto* A=Cast<ACharacter>(Walker))A->GetCharacterMovement()->StopMovementImmediately();
    }else{
        PC->SetInputMode(FInputModeGameOnly());
        Settings(true);
    }
}
FString ATownMode::RowValue(int32 Row)const
{
    switch(Row){
        case 0:return TEXT("Enter");
        case 1:return FString::Printf(TEXT("%+.2f EV"),Brightness*.22f);
        case 2:return FString::Printf(TEXT("%d / 3"),Fill);
        case 3:return Distance==0?TEXT("Close"):Distance==1?TEXT("Follow"):TEXT("Wide");
        case 4:return Economy?TEXT("Performance"):TEXT("Quality");
        case 5:return Models[Profile];
        case 6:return FString::Printf(TEXT("%d / 8"),Look+1);
        case 7:return bDusk?TEXT("Sunset"):TEXT("Daylight");
        case 8:return Guidance?TEXT("On"):TEXT("Off");
        default:return TEXT("Start over");
    }
}
void ATownMode::Adjust(int32 D)
{
    if(Option==0){ToggleMenu();return;}
    if(Option==1)Brightness=FMath::Clamp(Brightness+D,-4,4);
    if(Option==2)Fill=FMath::Clamp(Fill+D,0,3);
    if(Option==3)Distance=(Distance+3+D)%3;
    if(Option==4)Economy=!Economy;
    if(Option==5)Garage(D);
    if(Option==6){Look=(Look+8+D)%8;Dress(Cast<ACharacter>(Walker),Look);}
    if(Option==7)Hour();
    if(Option==8)Guidance=!Guidance;
    if(Option==9){Brewing=false;Step=0;RunTime=0;Travelled=false;Notice(TEXT("Start at Amrit Sudha, C Gate"));ToggleMenu();return;}
    Configure();
}
void ATownMode::ToggleMap()
{
    if(MapOpen){ToggleMenu();return;}
    if(!Menu)ToggleMenu();
    MapOpen=true;
    Destination=Step<5?RouteStops[Step]:0;
}
bool ATownMode::Options(float Dt)
{
    auto* PC=GetWorld()->GetFirstPlayerController();
    auto Press=[PC](FKey K){return PC->WasInputKeyJustPressed(K);};
    if(Reel>=0)return false;
    if(Press(EKeys::N)){ToggleMap();return true;}
    if(MapOpen){
        if(Press(EKeys::Tab)||Press(EKeys::P)||Press(EKeys::F1)){MapOpen=false;return true;}
        if(Press(EKeys::Up)||Press(EKeys::W))Destination=(Destination+6)%7;
        if(Press(EKeys::Down)||Press(EKeys::S))Destination=(Destination+1)%7;
        bool Travel=Press(EKeys::Enter);
        const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five,EKeys::Six,EKeys::Seven};
        for(int i=0;i<7;i++)if(Press(Keys[i])){Destination=i;Travel=true;}
        if(Press(EKeys::LeftMouseButton)){
            float X,Y;int32 W,H;PC->GetViewportSize(W,H);
            if(W>0&&H>0&&PC->GetMousePosition(X,Y)){
                const float S=FMath::Min(W/1280.f,H/720.f);
                X=(X-W*.5f)/S+640;Y=(Y-H*.5f)/S+360;
                const int Row=FMath::FloorToInt((Y-161)/55);
                if(X>=868&&X<=1200&&Row>=0&&Row<7){Destination=Row;Travel=true;}
                else if(X>1060&&Y<110){ToggleMenu();return true;}
            }
        }
        if(Travel){ToggleMenu();Visit(Destination);}
        return true;
    }
    if(Press(EKeys::Tab)||Press(EKeys::P)||Press(EKeys::F1)){ToggleMenu();return true;}
    if(!Menu){
        if(PC->GetPawn()==Walker){
            // Keyboard-only navigation also works when pointer capture is unavailable.
            const float F=PC->IsInputKeyDown(EKeys::Up)-PC->IsInputKeyDown(EKeys::Down);
            const float Y=PC->IsInputKeyDown(EKeys::Right)-PC->IsInputKeyDown(EKeys::Left);
            if(Y||F){
                FRotator Aim=PC->GetControlRotation();Aim.Yaw+=Y*Dt*107;
                PC->SetControlRotation(Aim);
                Walker->AddMovementInput(FRotator(0,Aim.Yaw,0).Vector(),F);
            }
        }
        return false;
    }
    if(Press(EKeys::Up)||Press(EKeys::W))Option=(Option+9)%10;
    if(Press(EKeys::Down)||Press(EKeys::S))Option=(Option+1)%10;
    if(Press(EKeys::Left)||Press(EKeys::A))Adjust(-1);
    else if(Press(EKeys::Right)||Press(EKeys::D)||Press(EKeys::Enter))Adjust(1);
    else if(Press(EKeys::LeftMouseButton)){
        float X,Y;int32 W,H;PC->GetViewportSize(W,H);
        if(PC->GetMousePosition(X,Y)){
            float S=FMath::Min(W/1280.f,H/720.f);
            X=(X-W*.5f)/S+640;Y=(Y-H*.5f)/S+360;
            int R=FMath::FloorToInt((Y-159)/41);
            if(X>=183&&X<=715&&R>=0&&R<10){Option=R;Adjust(X<508?-1:1);}
            else if(X>984&&X<1108&&Y>79&&Y<144)ToggleMenu();
        }
    }
    return true;
}
void ATownMode::Advance(int32 Station)
{
    if(Step==5){Notice(TEXT("Tea delivered. Restart from Tab > Tea run."));return;}
    if(Step!=Station){Notice(Tasks[Step]);return;}
    if(Step==0){Travelled=false;RunTime=0;}
    if(Step==3){
        if(!Brewing){
            Brewing=true;BrewTime=0;MessageTime=0;
            return;
        }
        const float Now=Heat();
        if(Now<BrewLow||Now>BrewHigh){
            Notice(Now<BrewLow?TEXT("Too weak. Wait for green."):TEXT("Too hot. Let it cool."));
            MessageTime=1.1f;
            if(bRouteCheck)UE_LOG(LogTemp,Display,TEXT("TEA retry %.2f"),Now);
            return;
        }
        Brewing=false;
        UE_LOG(LogTemp,Display,TEXT("TEA brewed %.2f"),Now);
    }
    if(++Step==5){
        LastTime=RunTime;
        if(!Travelled&&(Record<=0||Record>RunTime)){Record=RunTime;Settings(true);}
        Notice(FString::Printf(TEXT("Tea delivered    /    %.1f s    /    %s"),RunTime,Travelled?TEXT("Explorer"):TEXT("Road run")));
        MessageTime=7;
    }else Notice(Done[Step-1]);
    UE_LOG(LogTemp,Display,TEXT("TEA order %d of 5"),Step);
}
