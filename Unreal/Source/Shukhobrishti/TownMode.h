#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "TownMode.generated.h"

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
