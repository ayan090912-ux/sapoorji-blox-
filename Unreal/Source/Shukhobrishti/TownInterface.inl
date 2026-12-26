// All positions use a centered 1280 x 720 design area.
void ATownHUD::DrawHUD()
{
    Super::DrawHUD();
    auto* M=GetWorld()->GetAuthGameMode<ATownMode>();
    if(!M||!Canvas||M->Watching()||!PlayerOwner||!PlayerOwner->GetPawn())return;
    const float S=FMath::Min(Canvas->SizeX/1280.f,Canvas->SizeY/720.f);
    const float X=(Canvas->SizeX-1280*S)*.5f,Y=(Canvas->SizeY-720*S)*.5f;
    FLinearColor Navy(.008,.019,.027,.91),Paper(.947,.947,.88),Mint(.32,.96,.74),Gold(1,.644,.206),Grey(.55,.686,.715);
    auto Rect=[&](float L,float T,float W,float H,FLinearColor C){DrawRect(C,X+L*S,Y+T*S,W*S,H*S);};
    auto Text=[&](FString Label,float L,float T,float Scale,FLinearColor C,bool Centre=false){
        float W,H;auto* Font=GEngine->GetMediumFont();
        GetTextSize(Label,W,H,Font,S*Scale);
        DrawText(Label,C,X+L*S-(Centre?W*.5f:0),Y+T*S,Font,Scale*S);
    };
    if(M->MapOpen){
#include "TownAtlas.inl"
        return;
    }
    if(M->Menu){
        DrawRect(FLinearColor(.005,.012,.018,.54),0,0,Canvas->SizeX,Canvas->SizeY);
        Rect(155,65,970,590,Navy);Rect(155,65,970,4,Mint);
        Text(TEXT("New Town"),184,87,2.28,Paper);
        Text(TEXT("OPTIONS   /   CONTROLS"),184,126,.96,Mint);
        Text(TEXT("TAB   Close"),997,102,1.12,Gold);
        static const TCHAR* Rows[]={TEXT("Resume"),TEXT("Exposure"),TEXT("Shadow detail"),TEXT("Camera"),TEXT("Rendering"),TEXT("Garage"),TEXT("Character"),TEXT("Time of day"),TEXT("Route guide"),TEXT("Tea run")};
        for(int i=0;i<10;i++){
            float Top=159+41*i;
            const bool On=M->Option==i;
            Rect(183,Top,532,38,On?FLinearColor(.064,.166,.166,.99):FLinearColor(.021,.045,.055,.7));
            if(On)Rect(183,Top,3,38,Mint);
            Text(Rows[i],201,Top+9,1.23,Paper);
            Text(M->RowValue(i),566,Top+9,1.16,On?Mint:Grey,true);
            if(i>0&&i<9){Text(TEXT("<"),432,Top+9,1.22,Mint);Text(TEXT(">"),683,Top+9,1.22,Mint);}
        }
        Text(TEXT("PLAY"),752,162,1.04,Mint);
        const TCHAR* Help[]={TEXT("WASD   Move / drive"),TEXT("Mouse   Look around"),TEXT("Shift   Sprint       Space   Jump / brake"),TEXT("E   Interact / drive / park"),TEXT("B   Call car      G   Change parked car"),TEXT("R   Boulevard sprint"),TEXT("C   Camera tour       T   Light       V   Look"),TEXT("1   C Gate         2   Homes        3   Lake"),TEXT("4   Car               5   J Gate"),TEXT("6   Spencer's    7   Tea stall"),TEXT("M   Route guide         N   Town map")};
        for(int i=0;i<11;i++)Text(Help[i],752,191+29*i,1.05,Paper);
        Text(TEXT("ARROWS   Select / change       ENTER   Confirm       or click a row"),185,601,1.06,Grey);
        if(M->Record>0)Text(FString::Printf(TEXT("Best road run    %.1fs"),M->Record),855,583,1.03,Gold);
        if(M->BestSprint>0)Text(FString::Printf(TEXT("Best sprint        %.2fs"),M->BestSprint),855,610,1.03,Gold);
        if(M->MessageTime>0&&M->Option==5)Text(M->Message,752,539,.94,Gold);
        return;
    }
    const bool Driving=PlayerOwner->GetPawn()==M->Motor;
    Rect(26,26,289,65,Navy);Rect(26,26,4,65,Mint);
    Text(TEXT("NEW TOWN    /    KOLKATA"),45,36,.92,Mint);
    Text(M->Place,45,57,1.29,Paper);
    Rect(962,26,108,41,Navy);Text(TEXT("N   Map"),1016,37,1.15,Mint,true);
    Rect(1076,26,178,41,Navy);Text(TEXT("TAB    Controls"),1165,37,1.15,Paper,true);
    static const TCHAR* Nodes[]={TEXT("Amrit Sudha   /   Sweets"),TEXT("Nitu Grocery   /   Tea"),TEXT("Spencer's   /   Milk"),TEXT("Jahangir   /   Brew chai"),TEXT("J Gate   /   Deliver")};
    if(M->Guidance&&M->Gate<0&&!M->Flat){
        Rect(26,101,289,98,Navy);
        Text(M->Step==5?TEXT("TEA DELIVERED"):FString::Printf(TEXT("TEA RUN    %d / 5"),M->Step),45,113,.96,Gold);
        if(M->Step<5){
            auto Stop=Town::Shops[M->Step];
            FVector To=Town::At(Stop.X,Stop.Y,2.8)-PlayerOwner->GetPawn()->GetActorLocation();
            const float Dist=To.Size2D()/100;
            const float Angle=FMath::FindDeltaAngleDegrees(float(PlayerOwner->PlayerCameraManager->GetCameraRotation().Yaw),float(To.Rotation().Yaw));
            const FString Turn=FMath::Abs(Angle)<20?TEXT("ahead"):FMath::Abs(Angle)>150?TEXT("behind"):Angle<0?TEXT("left"):TEXT("right");
            Text(Nodes[M->Step],45,135,1.22,Paper);
            Text(FString::Printf(TEXT("%.0f m %s    /    %d   Travel"),Dist,*Turn,M->RouteStops[M->Step]+1),45,166,1.01,Grey);
            if(M->Step)Text(FString::Printf(TEXT("%.0fs"),M->RunTime),240,113,.94,Gold);
            if(Dist>5.55f&&FMath::Abs(Angle)<48.f){
                const float Mark=FMath::Clamp(640+Angle*10.7f,370.f,940.f);
                Rect(Mark-36,26,72,26,Navy);
                Rect(Mark-36,26,72,2,Gold);
                Text(FString::Printf(TEXT("%.0fm"),Dist),Mark,31,.96,Gold,true);
                Text(TEXT("v"),Mark,48,1.15,Gold,true);
            }
        }else{
            Text(FString::Printf(TEXT("%.1fs    /    %s"),M->LastTime,M->Travelled?TEXT("Explorer"):TEXT("Road run")),45,135,1.2,Paper);
            Text(TEXT("Tab    Restart tea run"),45,166,1.01,Grey);
        }
        for(int i=0;i<5;i++)Rect(45+i*50,190,46,3,i<M->Step?Mint:FLinearColor(.12,.19,.218));
    }
    if(Driving){
        Rect(1005,591,249,102,Navy);Rect(1005,591,4,102,Mint);
        const int Gear=M->Drive->GetCurrentGear();
        Text(FString::Printf(TEXT("%d"),FMath::RoundToInt(M->Speed)),1025,602,2.38,Paper);
        Text(TEXT("km/h"),1125,620,1.02,Grey);
        const FString Shift=Gear<0?TEXT("R"):Gear==0?TEXT("N"):FString::FromInt(Gear);
        Text(Shift,1226,606,1.78,Gold,true);
        Text(M->RowValue(5),1026,656,1.04,Mint);
        Rect(1026,682,208,3,Grey);
        Rect(1026,682,208*FMath::Min(1.f,M->Speed/200.f),3,Mint);
        if(M->Gate>=0){
            const FVector Goal=Town::At(780+M->Gate*55,433,4.7);
            const FVector Delta=Goal-M->Motor->GetActorLocation();
            Rect(423,26,434,68,Navy);
            Text(FString::Printf(TEXT("GATE  %d / 9     %dm"),M->Gate+1,FMath::RoundToInt(float(Delta.Size2D()/100))),445,42,1.26,Mint);
            Text(FString::Printf(TEXT("%.2f s"),M->Elapsed),774,42,1.26,Paper,true);
            for(int i=0;i<9;i++)Rect(445+i*44,79,39,4,i<M->Gate?Gold:FLinearColor(.12,.19,.218));
            // Use the world-space lane edges so the beacon stays aligned at all camera distances.
            const auto* Cam=PlayerOwner->PlayerCameraManager.Get();
            if(FVector::DotProduct(Goal-Cam->GetCameraLocation(),Cam->GetCameraRotation().Vector())>150){
                FVector A=Project(Goal-FVector(0,536,0)),B=Project(Goal+FVector(0,536,0));
                FVector Base=Project(Goal-FVector(0,536,445));
                if(A.X<B.X){
                    const float Width=(B.X-A.X)/S,Height=(Base.Y-A.Y)/S;
                    const float Left=(A.X-X)/S,Top=(A.Y-Y)/S;
                    const FLinearColor Tint=M->Gate==8?Gold:Mint;
                    Rect(Left,Top,Width,3,Tint);
                    for(float Edge:{Left,Left+Width-4}){
                        Rect(Edge,Top,4,Height,Tint);
                        Rect(Edge-5,Top,14,5,Tint);
                    }
                }
            }
        }
    }
    if(M->Brewing){
        Rect(412,510,456,119,Navy);
        Text(TEXT("BREW CHAI"),434,524,1.08,Gold);
        Text(TEXT("Press E in the green zone"),593,524,1.02,Paper,false);
        const float Marker=434+412*M->Heat();
        Rect(434,559,412,15,FLinearColor(.14,.21,.24));
        Rect(434+412*M->BrewLow,559,412*(M->BrewHigh-M->BrewLow),15,Mint);
        Rect(Marker-3,552,6,29,Paper);
        Text(M->MessageTime>0?M->Message:TEXT("Weak                  Ready                  Hot"),640,593,1.04,M->MessageTime>0?Gold:Grey,true);
    }else{
        const FString Call=M->MessageTime>0?M->Message:Driving?FString():M->Hint;
        if(!Call.IsEmpty()){
            float W,H;GetTextSize(Call,W,H,GEngine->GetMediumFont(),1.23*S);
            float Top=Driving?145:584;
            Rect(640-W/S*.5f-20,Top,W/S+40,42,Navy);Text(Call,640,Top+11,1.23,Gold,true);
        }
    }
    FString Controls=Driving?TEXT("WASD   Drive      SPACE   Brake      E   Park      G   Car      R   Sprint"):
        TEXT("WASD   Walk     SHIFT   Run     E   Interact     4   Car     B   Call     V   Look     M   Guide");
    if(M->Gate>=0)Controls=TEXT("WASD   Drive      SPACE   Brake      R   Cancel sprint");
    Rect(26,651,Driving?447:682,42,Navy); Text(Controls,46,663,1.08,Paper);
}
// Exercise the real interaction range at all stops and both vehicle meshes.
void ATownMode::RouteCheck(float Dt)
{
    AuditWait+=FMath::Min(Dt,.12f);
    if(AuditStep==13&&Brewing){
        if(BrewTime<1.48f)return;
        Interact();
        if(Brewing)return;
    }
    if(AuditWait<(AuditStep==0?4.8f:1.66f))return;
    AuditWait=0;
    auto Snap=[this](const TCHAR* Name){
        auto File=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("Screenshots")/(FString(Name)+TEXT(".png")));
        FScreenshotRequest::RequestScreenshot(File,false,false);
        UE_LOG(LogTemp,Display,TEXT("LOCAL test %s step %d nearest %d hint %s"),Name,Step,Nearest,*Hint);
    };
    auto Input=[this](FKey Key,EInputEvent Event){
        auto* Controller=GetWorld()->GetFirstPlayerController();
        Controller->InputKey(FInputKeyEventArgs(GetWorld()->GetGameViewport()->Viewport,FInputDeviceId::CreateFromInternalId(0),Key,Event,Event==IE_Pressed?1.f:0.f,false,FPlatformTime::Cycles64()));
    };
    switch(AuditStep++){
        case 0:Snap(TEXT("Cgate"));break;
        case 1:ToggleMenu();Option=2;Snap(TEXT("Settings"));break;
        case 2:Adjust(1);ToggleMenu();MoveTo(Town::At(1182.5,579,1.33),-90);break;
        case 3:Snap(TEXT("Sweets"));Interact();break;
        case 4:MoveTo(Town::At(1173.5,579,1.32),-90);break;
        case 5:Interact();Snap(TEXT("Grocery"));Input(EKeys::N,IE_Pressed);break;
        case 6:Input(EKeys::N,IE_Released);
            UE_LOG(LogTemp,Display,TEXT("LOCAL map open %d stop %d"),int(MapOpen),Destination+1);
            Snap(TEXT("StreetMap"));break;
        case 7:Input(EKeys::Enter,IE_Pressed);break;
        case 8:Input(EKeys::Enter,IE_Released);
            UE_LOG(LogTemp,Display,TEXT("LOCAL map arrived %s"),*Place);
            Snap(TEXT("Plaza"));break;
        case 9:MoveTo(Town::At(1359,881,1.52),0);break;
        case 10:Interact();Snap(TEXT("Milk"));break;
        case 11:Visit(6);break;
        case 12:Interact();Interact();Snap(TEXT("Tapri"));break;
        case 13:Visit(4);break;
        case 14:Snap(TEXT("Jgate"));break;
        case 15:MoveTo(Town::At(602,550,1.38),90);break;
        case 16:Interact();Snap(TEXT("Delivery"));break;
        case 17:Visit(3);break;
        case 18:Snap(TEXT("Coupe"));break;
        case 19:Interact();break;
        case 20:Snap(TEXT("Drive"));break;
        case 21:Garage(1);break;
        case 22:Snap(TEXT("SecondCar"));break;
        case 23:Visit(1);break;
        case 24:Snap(TEXT("Spriha"));CheckStart=Walker->GetActorLocation();Input(EKeys::W,IE_Pressed);break;
        case 25:Input(EKeys::W,IE_Released);
            UE_LOG(LogTemp,Display,TEXT("LOCAL walk %.2fm"),FVector::Dist2D(CheckStart,Walker->GetActorLocation())*.01);
            Visit(2);break;
        case 26:Snap(TEXT("Waterfront"));break;
        case 27:Visit(0);Hour();break;
        case 28:Snap(TEXT("Sunset"));Input(EKeys::B,IE_Pressed);break;
        case 29:Input(EKeys::B,IE_Released);
            if(Motor)UE_LOG(LogTemp,Display,TEXT("LOCAL car bay %.1fm"),FVector::Dist2D(Motor->GetActorLocation(),Walker->GetActorLocation())*.01);
            break;
        default:GEngine->Exec(GetWorld(),TEXT("QUIT"));break;
    }
}
