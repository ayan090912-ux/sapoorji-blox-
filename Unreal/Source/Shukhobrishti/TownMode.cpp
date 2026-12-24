#include "TownMode.h"
#include "Engine/World.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInterface.h"
#include "Components/PointLightComponent.h"
#include "Camera/PlayerCameraManager.h"
#include "HAL/FileManager.h"
#include "Engine/SkeletalMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Components/CapsuleComponent.h"
#include "Engine/PointLight.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/DirectionalLight.h"
#include "EngineUtils.h"
#include "Components/LightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "CineCameraActor.h"
#include "CineCameraComponent.h"
#include "ChaosVehicleMovementComponent.h"
#include "UnrealClient.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "UObject/ConstructorHelpers.h"
#include "Engine/GameViewportClient.h"
#include "InputKeyEventArgs.h"

namespace Town
{
    FVector At(double X,double Y,double H=1.15) { return FVector((X-710)*100,(Y-540)*100,H*100); }
    struct FStop { const TCHAR* Name; double X,Y,Yaw; };
    constexpr FStop Stops[] = {
        {TEXT("C-GATE MARKET"),1178,586,-90}, {TEXT("SPRIHA WALK"),863,343,180},
        {TEXT("ISLAND BRIDGE"),711,585,90}, {TEXT("NEW TOWN BOULEVARD"),724.5,436,-38},
        {TEXT("J GATE"),602,543,90},{TEXT("DLF NEW TOWN HEIGHTS"),1351,881,0},
        {TEXT("JAHANGIR TEA STALL"),1253,881,180}
    };
    constexpr FStop Shops[] = {
        {TEXT("Amrit Sudha"),1182.5,576,0},{TEXT("Nitu Grocery"),1173.47,576,0},
        {TEXT("Spencer's"),1363,881,0},{TEXT("Jahangir Tea Stall"),1247.5,881,0},
        {TEXT("J Gate"),602,553,0}
    };
    const FVector Inside[] = {At(0,0),At(600-.76,551-3.76,81.07),At(710+4.62,551-3.79,81.07),At(820+6.12,551-4.27,81.07)};
}

ATownMode::ATownMode()
{
    PrimaryActorTick.bCanEverTick=true; PrimaryActorTick.bStartWithTickEnabled=true;
    static ConstructorHelpers::FClassFinder<APawn> Person(TEXT("/Game/ThirdPerson/Blueprints/BP_ThirdPersonCharacter"));
    static ConstructorHelpers::FClassFinder<APlayerController> ControllerBP(TEXT("/Game/ThirdPerson/Blueprints/BP_ThirdPersonPlayerController"));
    static ConstructorHelpers::FClassFinder<APawn> Sports(TEXT("/Game/VehicleTemplate/Blueprints/SportsCar/BP_VehicleAdvSportsCar"));
    if(Person.Succeeded()) DefaultPawnClass=Person.Class;
    if(ControllerBP.Succeeded()) PlayerControllerClass=ControllerBP.Class;
    CarClass=Sports.Class;
    static ConstructorHelpers::FObjectFinder<USkeletalMesh> First(TEXT("/Game/NewTown/People/SK_Resident.SK_Resident"));
    static ConstructorHelpers::FObjectFinder<USkeletalMesh> Second(TEXT("/Game/NewTown/Neighbours/SK_Neighbour.SK_Neighbour"));
    Resident=First.Object;
    Neighbour=Second.Object;
    static ConstructorHelpers::FObjectFinder<USkeletalMesh> Casual(TEXT("/Game/NewTown/Runner/SK_Runner.SK_Runner"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Frame(TEXT("/Game/NewTown/Meshes/SM_Coupe.SM_Coupe"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Left(TEXT("/Game/NewTown/Meshes/SM_RimLeft.SM_RimLeft"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Right(TEXT("/Game/NewTown/Meshes/SM_RimRight.SM_RimRight"));
    static ConstructorHelpers::FObjectFinder<UMaterialInterface> Paint(TEXT("/Game/NewTown/Materials/M_Coachwork.M_Coachwork"));
    Runner=Casual.Object;CoupeBody=Frame.Object;WheelLeft=Left.Object;WheelRight=Right.Object;Enamel=Paint.Object;
    HUDClass=ATownHUD::StaticClass();
}
void ATownMode::BeginPlay()
{
    Super::BeginPlay();
    bRouteCheck=FParse::Param(FCommandLine::Get(),TEXT("TownRouteCheck"));
    bAudit=FParse::Param(FCommandLine::Get(),TEXT("TownAudit"));
    bRecord=FParse::Param(FCommandLine::Get(),TEXT("TownFilm"));
    bRoadCheck=FParse::Param(FCommandLine::Get(),TEXT("TownRoadCheck"));
    if(bRecord){
        IFileManager::Get().MakeDirectory(*(FPaths::ProjectSavedDir()/TEXT("Tour")),true);
        int32 Shot=0;
        if(FParse::Value(FCommandLine::Get(),TEXT("TownShot="),Shot)&&Shot>=1&&Shot<=5){
            CaptureFrame=96*(Shot-1);
            EndFrame=96*Shot;
        }
    }
    FActorSpawnParameters Params;
    Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    if(CarClass) Motor=GetWorld()->SpawnActor<APawn>(CarClass,Town::At(728,433,1.1),FRotator::ZeroRotator,Params);
    if(Motor) Drive=Motor->FindComponentByClass<UChaosVehicleMovementComponent>();
    Lens=GetWorld()->SpawnActor<ACineCameraActor>();
    if(Lens){
        auto* C=Lens->GetCineCameraComponent();
        C->SetCurrentFocalLength(24);
        C->FocusSettings.FocusMethod=ECameraFocusMethod::Disable;
        C->bConstrainAspectRatio=false;
    }
    for(TActorIterator<AStaticMeshActor> It(GetWorld());It;++It) if(It->ActorHasTag(TEXT("Residence")))Homes.Add(*It);
    UE_LOG(LogTemp,Display,TEXT("TOWN ready | homes %d | Chaos car %d"),Homes.Num(),Drive!=nullptr);
}
void ATownMode::Dress(ACharacter* Person,int32 Style)
{
    if(!Person)return;
    USkeletalMesh* Model=(Style%3==0)?Runner.Get():((Style%3==1)?Neighbour.Get():Resident.Get());
    if(!Model)return;
    auto* Mesh=Person->GetMesh();
    Mesh->EmptyOverrideMaterials();
    Mesh->SetSkeletalMesh(Model);
    const int32 Slot=Mesh->GetMaterialIndex(Style%3==0?FName("Town_shirt6"):(Style%3==1?FName("Town_shirt3"):FName("Town_shirt5")));
    static const FLinearColor Fabric[]={
        {.93f,.84f,.66f},{1.46f,.53f,.35f},{.55f,2.65f,1.94f},{.18f,.54f,.66f},
        {.69f,1.57f,2.3f},{2.04f,1.29f,.66f},{.8f,.25f,.12f},{.36f,.74f,1.62f}
    };
    if(Slot!=INDEX_NONE)
        if(auto* Mat=Mesh->CreateDynamicMaterialInstance(Slot))
            Mat->SetVectorParameterValue(TEXT("Fabric"),Fabric[Style%UE_ARRAY_COUNT(Fabric)]);
}
void ATownMode::Populate()
{
    using Town::At;
    struct FRoute { double X,Y,DestX,DestY; int32 Style; float Scale; };
    const FRoute Routes[]={
        {1174.2,572,1174.2,572,2,1.f},{1183.2,572,1183.2,572,1,.95f},
        {1244.4,881,1244.4,881,5,1.f},{1373.7,883.2,1373.7,883.2,4,.96f},
        {1173,578.4,1190,578.4,5,.95f},{1184,583.5,1168,583.5,6,1.02f},
        {1187,591,1167,591,7,.96f},{1166,587,1190,587,2,.98f},
        {1346,875,1359,875,3,.98f},{1358,884,1344,884,7,.93f},
        {596,546,610,546,2,.99f},{1251,875,1251,885,1,.97f},
        {844,341.3,751,341.3,1,.97f},{820,345,872,345,4,1.04f},
        {786,343,867,343,3,.93f},{710,598,710,617,5,.95f},{712,609,712,582,0,1.f}
    };
    for(auto& Row:Routes){
        const FVector Origin=At(Row.X,Row.Y,1.55),Dest=At(Row.DestX,Row.DestY,1.55);
        const bool Moving=Origin!=Dest;
        const float Yaw=Moving?(Dest-Origin).Rotation().Yaw:(Row.X>1360?180:Row.X>1200?0:90);
        FActorSpawnParameters Params;
        Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AdjustIfPossibleButDontSpawnIfColliding;
        ACharacter* Person=GetWorld()->SpawnActor<ACharacter>(DefaultPawnClass,Origin,FRotator(0,Yaw,0),Params);
        if(!Person)continue;
        Person->SetActorScale3D(FVector(Row.Scale));
        Person->GetCapsuleComponent()->SetCollisionResponseToChannel(ECC_Pawn,ECR_Ignore);
        Dress(Person,Row.Style);
        auto* Move=Person->GetCharacterMovement();
        Move->bRunPhysicsWithNoController=true;
        Move->bOrientRotationToMovement=true;
        Move->MaxWalkSpeed=118+9*(Row.Style%4);
        Move->SetMovementMode(MOVE_Falling);
        Person->GetMesh()->SetCullDistance(12000);
        if(Moving)People.Add({Person,Origin,Dest,false,0});
    }
    UE_LOG(LogTemp,Display,TEXT("TOWN foot traffic %d"),People.Num());
}
void ATownMode::Stroll(float Dt)
{
    APawn* Current=GetWorld()->GetFirstPlayerController()->GetPawn();
    for(auto& Route:People){
        auto* Person=Route.Character.Get();
        if(!Person)continue;
        const FVector P=Person->GetActorLocation();
        if(FVector::DistSquared2D(Current->GetActorLocation(),P)>14500.*14500. && Reel<0)continue;
        if(Route.Pause>0){Route.Pause-=Dt;continue;}
        const FVector Delta=(Route.Returning?Route.Start:Route.End)-P;
        if(Delta.SizeSquared2D()<40*40){
            Route.Returning=!Route.Returning;
            Route.Pause=2.f;
        }else Person->AddMovementInput(Delta.GetSafeNormal2D(),1,true);
    }
}
void ATownMode::Notice(const FString& Text){Message=Text;MessageTime=3.4f;}
bool ATownMode::Park()
{
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(!Motor||!PC||PC->GetPawn()!=Motor)return true;
    if(Drive&&FMath::Abs(Drive->GetForwardSpeed())>230){Notice(TEXT("Brake before stepping out"));return false;}
    if(Drive){Drive->SetThrottleInput(0);Drive->SetHandbrakeInput(true);}
    Walker->SetActorEnableCollision(true);
    for(int Side:{1,-1}){
        FVector Goal=Motor->GetActorLocation()+Motor->GetActorRightVector()*Side*235+FVector(0,0,115);
        if(Walker->TeleportTo(Goal,FRotator(0,Motor->GetActorRotation().Yaw,0))){
            Walker->SetActorHiddenInGame(false);PC->Possess(Walker);Gate=-1;return true;
        }
    }
    Walker->SetActorEnableCollision(false);Notice(TEXT("Park somewhere with space to step out"));return false;
}
void ATownMode::MoveTo(FVector Target,float Yaw)
{
    if(!Walker||!Park())return;
    if(auto* C=Cast<ACharacter>(Walker))C->GetCharacterMovement()->StopMovementImmediately();
    if(Walker->TeleportTo(Target,FRotator(0,Yaw,0)))GetWorld()->GetFirstPlayerController()->SetControlRotation(FRotator(-9,Yaw,0));
    else Notice(TEXT("The destination is blocked"));
}
void ATownMode::Visit(int32 Index)
{
    const auto& P=Town::Stops[Index];
    if(!Park())return;
    if(Step>0&&Step<5)Travelled=true;
    Brewing=false;Flat=0;
    if(Index==3 && Motor){
        MoveTo(Motor->GetActorLocation()-Motor->GetActorForwardVector()*350+Motor->GetActorRightVector()*300+FVector(0,0,121),Motor->GetActorRotation().Yaw-38);
    }else MoveTo(Town::At(P.X,P.Y,1.43),P.Yaw);
    Place=P.Name;
}
void ATownMode::Interact()
{
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(PC->GetPawn()==Motor){Park();return;}
    if(Flat){Flat=0;MoveTo(Door,DoorYaw);return;}
    if(Nearest==4&&Drive){
        Walker->SetActorHiddenInGame(true);Walker->SetActorEnableCollision(false);
        PC->Possess(Motor);Drive->SetHandbrakeInput(false);
        Configure();MessageTime=0;return;
    }
    if(Nearest>=5){
        Advance(Nearest-5);
    } else if(Nearest>0) {
        Door=Walker->GetActorLocation();DoorYaw=PC->GetControlRotation().Yaw;
        Flat=Nearest;MoveTo(Town::Inside[Flat],Flat==1?80:135);
    }
}
void ATownMode::Hour()
{
    bDusk=!bDusk;
    for(TActorIterator<ADirectionalLight> It(GetWorld());It;++It){
        It->SetActorRotation(bDusk?FRotator(-9,-54,0):FRotator(-32,-55,0));
        It->GetLightComponent()->SetIntensity(bDusk?3.2f:6.4f);
        It->GetLightComponent()->SetLightColor(bDusk?FLinearColor(1,.53,.27):FLinearColor(1,.96,.896));
    }
    for(TActorIterator<APointLight> It(GetWorld());It;++It){
        auto* Light=It->GetLightComponent();
        if(It->GetActorLocation().Z<1000 && It->GetActorLocation().Z>345){

            if(Light->Intensity<=4)Light->SetIntensity(bDusk?3.8f:.42f);
        }
    }
    Configure();
    Notice(bDusk?TEXT("Golden hour"):TEXT("Afternoon"));
}
void ATownMode::Survey(float Seconds)
{
    using namespace Town;
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(Reel<0){
        if(!Lens||!Park())return;
        Reel=0;PC->SetIgnoreMoveInput(true);PC->SetIgnoreLookInput(true);
        PC->SetViewTargetWithBlend(Lens,.45f);
    } else Reel+=Seconds;
    if(Reel>=20||Seconds<0){
        PC->SetIgnoreMoveInput(false);PC->SetIgnoreLookInput(false);PC->SetViewTargetWithBlend(Walker,.6f);Reel=-1;return;
    }
    struct FShot {FVector Start,End,Target;};
    const FVector Focus=Motor?Motor->GetActorLocation()+FVector(0,0,63):At(728,433,.9);
    const FShot Shots[]={
      {At(1185,583,2.48),At(1175,583,1.71),At(1178,573,2.44)},
      {At(1347,874,3.61),At(1355,879,1.74),At(1366,881,3.13)},
      {At(1251,885,1.99),At(1249,879.15,1.66),At(1245.8,881,1.65)},
      {At(601,539,2.754),At(603,546,1.65),At(602,555,3.18)},
      {Focus+FVector(643,229,158),Focus+FVector(210,585,52),Focus}
    };
    const auto& Shot=Shots[FMath::Clamp(int32(Reel/4),0,4)];
    const FVector Eye=FMath::Lerp(Shot.Start,Shot.End,FMath::InterpEaseInOut(0.f,1.f,FMath::Fmod(Reel,4.f)*.25f,1.65f));
    Lens->SetActorLocationAndRotation(Eye,(Shot.Target-Eye).Rotation());
}
void ATownMode::Tick(float Dt)
{
    Super::Tick(Dt);
    APlayerController* PC=GetWorld()->GetFirstPlayerController();if(!PC||!PC->GetPawn())return;
    const auto Press=[PC](FKey K){return PC->WasInputKeyJustPressed(K);};
    if(!Walker){
        Walker=PC->GetPawn();Place=Town::Stops[0].Name;
        PreparePlay();
        Dress(Cast<ACharacter>(Walker),Look);
        Populate();
        PC->SetControlRotation(FRotator(-5,-90,0));
        UE_LOG(LogTemp,Display,TEXT("TOWN possessed %s"),*Walker->GetName());
    }
    if(bRouteCheck)RouteCheck(Dt);
    else if(bAudit&&!bRoadCheck&&!bRecord)Audit(Dt);
    if(Options(Dt))return;
    MessageTime-=Dt;
    if(Step>0&&Step<5)RunTime+=Dt;
    Stroll(Dt);
    if(bRecord){RecordFrame();return;}
    if(bRoadCheck){
        AuditWait+=Dt;
        if(!AuditStep && AuditWait>1){Visit(3);AuditStep=1;}
        else if(AuditStep==1 && Nearest==4 && AuditWait>2){Interact();AuditStep=2;}
        if(AuditWait>42 || AuditStep==4){
            UE_LOG(LogTemp,Display,TEXT("TOWN road check %s at %.2fs, %.1f km/h"),AuditStep==4?TEXT("finished"):TEXT("timeout"),Elapsed,Speed);
            GEngine->Exec(GetWorld(),TEXT("QUIT"));return;
        }
    }
    if(Reel>=0){Survey(Press(EKeys::C)?-1:Dt);return;}
    if(Press(EKeys::C)){Survey(0);return;}
    if(Press(EKeys::T))Hour();
    if(Press(EKeys::V)&&PC->GetPawn()==Walker){
        Look=(Look+1)%8;Dress(Cast<ACharacter>(Walker),Look);Settings(true);
    }
    if(Press(EKeys::G))Garage(1);
    if(Press(EKeys::B))CallCar();
    if(Press(EKeys::M)){Guidance=!Guidance;Settings(true);}
    if(Press(EKeys::Five))Visit(4);
    if(Press(EKeys::Six))Visit(5);
    if(Press(EKeys::Seven))Visit(6);
    if(Press(EKeys::One))Visit(0);
    if(Press(EKeys::Two))Visit(1);
    if(Press(EKeys::Three))Visit(2);
    if(Press(EKeys::Four))Visit(3);
    auto Pos=PC->GetPawn()->GetActorLocation();Hint.Empty();Nearest=0;
    if(!Flat){
        double Range=12000.*12000.;Place=TEXT("SHUKHOBRISHTI");
        for(const auto& Stop:Town::Stops){
            const double D=FVector::DistSquared2D(Pos,Town::At(Stop.X,Stop.Y));
            if(D<Range){Range=D;Place=Stop.Name;}
        }
        if(FMath::Abs(Pos.Y+12000)<2200)Place=Town::Stops[3].Name;
    }
    if(PC->GetPawn()==Motor&&Drive){
        const float Fwd=Drive->GetForwardSpeed();
        Speed=FMath::Abs(Fwd)*.036f;
        const int Direction=((bRoadCheck&&AuditStep>=2)||(bAudit&&AuditStep==17))?1:int(PC->IsInputKeyDown(EKeys::W))-int(PC->IsInputKeyDown(EKeys::S));
        const bool Braking=Direction*Fwd < -60;
        if(Direction&&!Braking) Drive->SetTargetGear(Direction<0?-1:FMath::Max(1,Drive->GetCurrentGear()),false);
        Drive->SetThrottleInput(Braking?0:FMath::Abs(Direction));
        Drive->SetBrakeInput(Braking?1:0);
        const float Steer=float(PC->IsInputKeyDown(EKeys::D))-float(PC->IsInputKeyDown(EKeys::A));
        Drive->SetSteeringInput(Steer);Turning(Dt,Steer);
        Drive->SetHandbrakeInput(PC->IsInputKeyDown(EKeys::SpaceBar));
        Hint=FString::Printf(TEXT("%d km/h    R  Sprint    E  Park"),FMath::RoundToInt(Speed));
        if(Press(EKeys::R)||(bAudit&&AuditStep==17&&Gate<0)||(bRoadCheck&&AuditStep==2)){
            if(Gate>=0){Gate=-1;Notice(TEXT("Sprint cancelled"));}
            else if(Speed>8)Notice(TEXT("Stop to start a sprint"));
            else{
                Motor->SetActorLocationAndRotation(Town::At(728,433,1),FRotator::ZeroRotator,false,nullptr,ETeleportType::ResetPhysics);
                if(Step>0&&Step<5)Travelled=true;
                Gate=0;Elapsed=0; if(bRoadCheck)AuditStep=3;
            }
        }
        if(Gate>=0){
            MessageTime=0;
            Elapsed+=Dt;FVector Goal=Town::At(780+Gate*55,433,2.4);
            Hint=FString::Printf(TEXT("%d km/h    GATE %d / 9   %.1fs   R  Cancel"),FMath::RoundToInt(Speed),Gate+1,Elapsed);
            if(FMath::Abs(Pos.Y-Goal.Y)<536&&FMath::Abs(Pos.X-Goal.X)<435){
                ++Gate;
                if(bRoadCheck){
                    UE_LOG(LogTemp,Display,TEXT("TOWN crossed %d at %.1f km/h"),Gate,Speed);
                    if(Gate==4)FScreenshotRequest::RequestScreenshot(FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("Screenshots/08Sprint.png")),false,false);
                }
                if(Gate==9){
                    const bool Improved=BestSprint<=0||Elapsed<BestSprint;
                    if(Improved){BestSprint=Elapsed;Settings(true);}
                    Notice(FString::Printf(TEXT("%s    %.2f s"),Improved?TEXT("New sprint record"):TEXT("Boulevard Sprint"),Elapsed));
                    Gate=-1;
                    if(bRoadCheck)AuditStep=4;
                }
            }
        }
    } else if(Flat){
        Hint=FString::Printf(TEXT("%d BHK      E  Return outside"),Flat);
        if(Pos.Z<7500){Flat=0;MoveTo(Door,DoorYaw);}
    } else {
        if(ACharacter* C=Cast<ACharacter>(Walker))C->GetCharacterMovement()->MaxWalkSpeed=PC->IsInputKeyDown(EKeys::LeftShift)?695:392;
        if(Motor&&FVector::Dist2D(Motor->GetActorLocation(),Pos)<540){Nearest=4;Hint=TEXT("E   Drive sports car");}
        float Best=570;
        for(int i=0;i<5;i++){
            if(Nearest==4&&i!=Step)continue;
            const auto& S=Town::Shops[i];float D=FVector::Dist2D(Pos,Town::At(S.X,S.Y));
            if(D<Best){Best=D;Nearest=5+i;Hint=FString::Printf(TEXT("E   %s   /   %s"),i==Step?TEXT("Interact"):TEXT("Visit"),S.Name);}
        }
        for(auto& A:Homes)if(!Nearest&&A.IsValid()&&FVector::DistSquared2D(A->GetActorLocation(),Pos)<2000*2000){
            const FVector P=A->GetActorTransform().InverseTransformPosition(Pos);
            const int B=A->ActorHasTag(TEXT("Spandan"))?1:A->ActorHasTag(TEXT("Sparsh"))?2:3;
            if(FMath::Abs(P.X)<360&&FMath::Abs(FMath::Abs(P.Y)-(B==1?700:1100))<410){
                Nearest=B;Hint=FString::Printf(TEXT("E   Enter %s   /   %d BHK"),*A->Tags.Last().ToString(),B);
            }
        }
        if(Pos.Z< -400||FMath::Abs(Pos.X)>72000||FMath::Abs(Pos.Y)>59000)Visit(0);
    }
    if(Brewing){
        if(Nearest==8)BrewTime+=Dt;
        else {Brewing=false;Notice(TEXT("Return to the stall to brew chai"));}
    }
    if(Press(EKeys::E))Interact();
}
#include "TownInterface.inl"
// Opt-in local integration test. Screenshots use the actual running game viewport.
void ATownMode::Audit(float Seconds)
{
    AuditWait+=Seconds;
    if(AuditWait<(AuditStep==0?4.0f:2.3f))return;
    AuditWait=0;
    auto Shot=[this](FString Name){
        const FString Path=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("Screenshots")/(Name+TEXT(".png")));
        FScreenshotRequest::RequestScreenshot(Path,false,false);
        UE_LOG(LogTemp,Display,TEXT("TOWN audit %s %s %s"),*Name,*GetWorld()->GetFirstPlayerController()->GetPawn()->GetActorLocation().ToString(),*Hint);
    };
    switch(AuditStep++){
    case 0: Shot(TEXT("01Market")); break;
    case 1: ToggleMap();Shot(TEXT("District"));break;
    case 2:
        if(MapOpen){ToggleMenu();Visit(1);--AuditStep;break;}
        Shot(TEXT("02Avenue"));break;
    case 3: MoveTo(Town::At(858.5,330,1.43),-90);break;
    case 4: Interact();break;
    case 5: Shot(TEXT("03Flat"));break;
    case 6: Visit(2);break;
    case 7: Shot(TEXT("04Lake"));break;
    case 8: Visit(3);break;
    case 9: Interact();break;
    case 10: Shot(TEXT("05Car"));break;
    case 11: if(Park()) { Hour(); Survey(0); }break;
    case 12: Shot(TEXT("06Film"));break;
    case 13: Survey(-1);MoveTo(Town::At(1182.5,578,1.43),-90);Dress(Cast<ACharacter>(Walker),1);break;
    case 14: Interact();Shot(TEXT("07Shops"));break;
    case 15: Visit(3);break;
    case 16: Interact();break;
    case 17: Shot(TEXT("08Sprint"));break;
    default: GEngine->Exec(GetWorld(),TEXT("QUIT"));break;
    }
}

// Record a frame-accurate 24 fps viewport sequence with settling time at each cut.
void ATownMode::RecordFrame()
{
    if(CaptureFrame>=EndFrame){
        if(bRoadCheck){
            Survey(-1);bRecord=false;
        }else GEngine->Exec(GetWorld(),TEXT("QUIT"));
        return;
    }
    if(Reel<0)Survey(0);
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(CaptureFrame==384&&!bDusk)Hour();
    Reel=CaptureFrame/24.f;
    Survey(0);
    if(Warmup>0){
        if(Warmup==30||Warmup==50){
            PC->SetViewTarget(Lens);
            if(PC->PlayerCameraManager)PC->PlayerCameraManager->SetGameCameraCutThisFrame();
        }
        --Warmup;
        return;
    }
    if(FScreenshotRequest::IsScreenshotRequested())return;
    const FString File=FString::Printf(TEXT("Tour/%04d.png"),CaptureFrame);
    FScreenshotRequest::RequestScreenshot(FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/File),false,false);
    if(++CaptureFrame%96==0)Warmup=30;
}

void ATownMode::CallCar()
{
    if(!Motor||!Drive||Flat||GetWorld()->GetFirstPlayerController()->GetPawn()!=Walker)return;
    const Town::FStop Bays[]={
        {TEXT("C Gate"),1175,589,180},{TEXT("J Gate"),596,547,0},
        {TEXT("Spencer's"),1347,883,-90},{TEXT("Tea Stall"),1252,886,0},
        {TEXT("Spriha Walk"),858,343,180},{TEXT("Bridge approach"),711,564,90},{TEXT("Boulevard"),728,433,0}
    };
    const Town::FStop* Best=nullptr;
    double DistanceSquared=14500.*14500.;
    for(const auto& Bay:Bays){
        const double D=FVector::DistSquared2D(Walker->GetActorLocation(),Town::At(Bay.X,Bay.Y));
        if(D<DistanceSquared&&D>330*330){Best=&Bay;DistanceSquared=D;}
    }
    if(!Best){Notice(TEXT("Move to a meeting point or press 4 to find the car"));return;}
    Drive->SetThrottleInput(0);Drive->SetBrakeInput(1);Drive->SetHandbrakeInput(true);
    Motor->SetActorLocationAndRotation(Town::At(Best->X,Best->Y,1),FRotator(0,Best->Yaw,0),false,nullptr,ETeleportType::ResetPhysics);
    Notice(FString::Printf(TEXT("Car waiting at %s    /   %.0f m"),Best->Name,FMath::Sqrt(DistanceSquared)*.01));
}
