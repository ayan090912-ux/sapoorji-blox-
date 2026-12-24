#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "TownMode.generated.h"

class UMeshComponent;
class UStaticMesh;
class UStaticMeshComponent;
class UMaterialInterface;
class UPointLightComponent;
class ACharacter;
class USkeletalMesh;
class ACineCameraActor;
class UChaosVehicleMovementComponent;

UCLASS()
class ATownMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ATownMode();
    virtual void BeginPlay() override;
    virtual void Tick(float Seconds) override;
    FString Place, Hint, Message;
    float MessageTime=0, Speed=0;
    bool Watching() const {return Reel>=0;}
private:
    UPROPERTY() TObjectPtr<APawn> Walker;
    UPROPERTY() TObjectPtr<APawn> Motor;
    UPROPERTY() TObjectPtr<ACineCameraActor> Lens;
    UPROPERTY() TObjectPtr<UChaosVehicleMovementComponent> Drive;
    UPROPERTY() TSubclassOf<APawn> CarClass;
    TArray<TWeakObjectPtr<AActor>> Homes;
    friend class ATownHUD;
    UPROPERTY() TObjectPtr<USkeletalMesh> Runner;
    UPROPERTY() TObjectPtr<UStaticMesh> CoupeBody;
    UPROPERTY() TObjectPtr<UStaticMesh> WheelLeft;
    UPROPERTY() TObjectPtr<UStaticMesh> WheelRight;
    UPROPERTY() TObjectPtr<UMaterialInterface> Enamel;
    UPROPERTY() TArray<TObjectPtr<UMeshComponent>> StandardParts;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Shell;
    UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Wheels;
    UPROPERTY() TObjectPtr<UPointLightComponent> Bounce;
    bool Menu=false,Economy=false,Guidance=true,bRouteCheck=false;
    int32 Profile=0, Brightness=0, Fill=2, Distance=1, Option=0, Step=0;
    float Spin=0, Steering=0, RunTime=0, Record=0, LastTime=0;
    bool Travelled=false, Brewing=false;
    float BestSprint=0, BrewTime=0;
    static constexpr float BrewLow=.62f, BrewHigh=.89f;
    float Heat() const { return 1.f-FMath::Abs(FMath::Fmod(BrewTime,4.f)*.5f-1.f); }
    void PreparePlay();
    void Appearance();
    void Configure();
    void Settings(bool Save);
    bool Options(float Dt);
    void Adjust(int32 Direction);
    void Garage(int32 Dir);
    void CallCar();
    FVector CheckStart;
    void Turning(float Dt,float Direction);
    void ToggleMenu();
    void ToggleMap();
    bool MapOpen=false;
    int32 Destination=0;
    static constexpr int32 RouteStops[]={0,0,5,6,4};
    void Advance(int32 Station);
    void RouteCheck(float Dt);
    FString RowValue(int32 Row) const;
    UPROPERTY() TObjectPtr<USkeletalMesh> Resident;
    UPROPERTY() TObjectPtr<USkeletalMesh> Neighbour;
    struct FPedestrian {
        TWeakObjectPtr<ACharacter> Character;
        FVector Start,End;
        bool Returning;
        float Pause;
    };
    TArray<FPedestrian> People;
    void Dress(ACharacter* Person,int32 Style);
    void Populate();
    void Stroll(float Dt);
    int32 Look=0;
    FVector Door;
    float DoorYaw=0, Reel=-1, Elapsed=0, AuditWait=0;
    int32 Flat=0, Nearest=0, Gate=-1, Stamps=0, AuditStep=0;
    bool bDusk=false, bAudit=false;
    void MoveTo(FVector Target,float Yaw);
    bool Park();
    void Interact();
    void Survey(float Seconds);
    void Visit(int32 Index);
    void Notice(const FString& Text);
    void Hour();
    void Audit(float Seconds);
    void RecordFrame();
    bool bRecord=false;
    int32 CaptureFrame=0, Warmup=50, EndFrame=480;
    bool bRoadCheck=false;
};

UCLASS()
class ATownHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
