// Included in DrawHUD. Plan coordinates in game metres relative to (710,540).
DrawRect(FLinearColor(.005,.012,.018,.72),0,0,Canvas->SizeX,Canvas->SizeY);
Rect(50,39,1180,642,Navy);
Rect(50,39,1180,4,Mint);
Text(TEXT("New Town"),78,59,1.96,Paper);
Text(TEXT("DISTRICT MAP"),276,74,.96,Mint);
Text(TEXT("N    Close map"),1067,71,1.09,Gold);
Rect(76,113,753,528,FLinearColor(.02,.06,.067));
const float ScaleM=.475f;
auto MapPoint=[=](float PlanX,float PlanY){return FVector2D(111+ScaleM*PlanX,119+ScaleM*PlanY);};
auto Here=[&](FVector P){return MapPoint(710+P.X*.01,540+P.Y*.01);};
auto Line=[&](FVector2D A,FVector2D B,FLinearColor Tint,float Thick){
    DrawLine(X+S*A.X,Y+S*A.Y,X+S*B.X,Y+S*B.Y,Tint,S*Thick);
};
for(int i=0;i<15;i++)Rect(111+100*ScaleM*i,113,1,528,FLinearColor(.15,.32,.36,.09));
for(int i=0;i<11;i++)Rect(76,119+100*ScaleM*i,753,1,FLinearColor(.15,.32,.36,.09));
// Use the transforms of the spawned blocks, including rotated rows and corner towers.
for(const auto& Home:M->Homes)if(Home.IsValid()){
    const FVector2D Centre=Here(Home->GetActorLocation());
    const FVector Axis=Home->GetActorForwardVector();
    const bool Low=Home->ActorHasTag(TEXT("Spandan"));
    const float Length=Low?15.3f:Home->ActorHasTag(TEXT("Sparsh"))?30:40;
    const FVector2D Half=FVector2D(Axis.X,Axis.Y)*(.42f*ScaleM*Length*Home->GetActorScale3D().X);
    Line(Centre-Half,Centre+Half,Low?FLinearColor(.057,.127,.135):FLinearColor(.094,.193,.196),Low?5:8.5);
}
struct FStreet {int16 X0,Y0,X1,Y1,Kind;};
static constexpr FStreet Lines[]={
#include "TownStreets.inl"
};
const FLinearColor Inks[]={FLinearColor(.183,.323,.294),FLinearColor(.138,.244,.27),
    FLinearColor(.336,.472,.479),FLinearColor(.454,.622,.612),FLinearColor(.053,.413,.658)};
constexpr float Weights[]={1,1.4f,3.3f,10,4};
for(const auto& L:Lines){
    const auto A=MapPoint(L.X0,L.Y0),B=MapPoint(L.X1,L.Y1);
    Line(A,B,Inks[L.Kind],Weights[L.Kind]);
    if(L.Kind==3)Line(A,B,FLinearColor(.031,.111,.09),3);
}
Text(TEXT("100 m"),102,573,.91,Grey);
Rect(102,594,ScaleM*100,2,Paper);Rect(102,589,2,7,Paper);Rect(148,589,2,7,Paper);
// The development plan places north toward the upper left. See ROAD-NOTES.md.
Text(TEXT("N"),775,136,1.07,Mint,true);
Line({787,158},{802,173},Mint,2);Line({787,158},{789,168},Mint,2);Line({787,158},{797,160},Mint,2);
Text(TEXT("TRAVEL"),868,121,1.02,Mint);
Text(TEXT("DISTANCE"),1100,121,.94,Grey);
const TCHAR* Labels[]={TEXT("C Gate market"),TEXT("Spriha Walk"),TEXT("Island bridge"),TEXT("Your car"),
                       TEXT("J Gate"),TEXT("Spencer's"),TEXT("Jahangir Tea Stall")};
auto Circle=[&](FVector2D Centre,float Radius,FLinearColor Tint,float Weight){
    FVector2D Prev=Centre+FVector2D(Radius,0);
    for(int i=1;i<=28;i++){
        const float Theta=i*2*PI/28;
        const auto Next=Centre+FVector2D(FMath::Cos(Theta),FMath::Sin(Theta))*Radius;
        Line(Prev,Next,Tint,Weight);Prev=Next;
    }
};
const FVector Origin=M->Flat?M->Door:PlayerOwner->GetPawn()->GetActorLocation();
const FVector2D Cursor=Here(Origin);
for(int i=0;i<7;i++){
    const auto& Node=Town::Stops[i];
    const FVector Goal=i==3&&M->Motor?M->Motor->GetActorLocation():Town::At(Node.X,Node.Y);
    const float Top=161+i*55;
    const bool On=i==M->Destination;
    const FLinearColor Badge=On?Mint:i==3?FLinearColor(.4,.736,1):Paper;
    Rect(868,Top,332,50,On?FLinearColor(.043,.157,.157):FLinearColor(.024,.058,.07));
    Rect(882,Top+12,26,26,Badge);
    Text(FString::FromInt(i+1),895,Top+15,1.11,Navy,true);
    Text(Labels[i],922,Top+14,1.12,On?Mint:Paper);
    Text(FString::Printf(TEXT("%dm"),FMath::RoundToInt(float(FVector::Dist2D(Origin,Goal)*.01))),1158,Top+16,.96,Grey,true);
    FVector2D Pin=Here(Goal);
    // Separate the parked car badge from its destination when both share a bay.
    if(i==3){
        for(int j=0;j<7;j++)if(j!=3){
            auto P=MapPoint(Town::Stops[j].X,Town::Stops[j].Y);
            if((Pin-P).Size()<26){Line(Pin,Pin+FVector2D(0,-32),Badge,2);Pin.Y-=32;break;}
        }
    }
    Rect(Pin.X-13,Pin.Y-13,26,26,Navy);
    Rect(Pin.X-11,Pin.Y-11,22,22,Badge);
    Text(FString::FromInt(i+1),Pin.X,Pin.Y-9,1.07,Navy,true);
}
Circle(Cursor,19,Gold,2.5f);
const float Heading=FMath::DegreesToRadians(float(PlayerOwner->GetControlRotation().Yaw));
const FVector2D Ahead(FMath::Cos(Heading),FMath::Sin(Heading)),Side(-Ahead.Y,Ahead.X);
for(float Sign:{-1.f,1.f})Line(Cursor+Ahead*29,Cursor+Ahead*20+Side*6*Sign,Gold,3);
Circle({889,581},7,Gold,2);
Text(M->Flat?TEXT("Building entrance"):TEXT("You"),908,572,1.01,Gold);
Text(TEXT("Arrows and Enter, 1-7 or click a row"),878,607,1.01,Paper);
Text(TEXT("Shortcuts count as an Explorer run"),878,634,.93,Grey);
