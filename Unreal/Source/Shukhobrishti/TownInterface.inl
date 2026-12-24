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
        const TCHAR* Help[]={TEXT("WASD   Move / drive"),TEXT("Mouse   Look around"),TEXT("Shift   Sprint       Space   Jump / brake"),TEXT("E   Interact / drive / park"),TEXT("B   Call car      G   Change parked car"),TEXT("R   Boulevard sprint"),TEXT("C   Camera tour       T   Light       V   Look"),TEXT("1   C Gate         2   Homes        3   Lake"),TEXT("4   Car               5   J Gate"),TEXT("6   Spencer's    7   Tea stall"),TEXT("M   Toggle route guide")};
        for(int i=0;i<11;i++)Text(Help[i],752,191+29*i,1.05,Paper);
        Text(TEXT("ARROWS   Select / change       ENTER   Confirm       or click a row"),185,601,1.06,Grey);
        if(M->Record>0)Text(FString::Printf(TEXT("Best road run    %.1fs"),M->Record),855,601,1.03,Gold);
        if(M->MessageTime>0&&M->Option==5)Text(M->Message,752,539,.94,Gold);
        return;
    }
    const bool Driving=PlayerOwner->GetPawn()==M->Motor;
    Rect(26,26,289,65,Navy);Rect(26,26,4,65,Mint);
    Text(TEXT("NEW TOWN    /    KOLKATA"),45,36,.92,Mint);
    Text(M->Place,45,57,1.29,Paper);
    Rect(1072,26,182,41,Navy);Text(TEXT("TAB    Controls"),1163,37,1.17,Paper,true);
    static const TCHAR* Nodes[]={TEXT("Amrit Sudha   /   Sweets"),TEXT("Nitu Grocery   /   Tea"),TEXT("Spencer's   /   Milk"),TEXT("Jahangir   /   Brew chai"),TEXT("J Gate   /   Deliver")};
    static const int Keys[]={1,1,6,7,5};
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
            Text(FString::Printf(TEXT("%.0f m %s    /    %d   Travel"),Dist,*Turn,Keys[M->Step]),45,166,1.01,Grey);
            if(M->Step)Text(FString::Printf(TEXT("%.0fs"),M->RunTime),240,113,.94,Gold);
            if(Dist>5.55f&&FMath::Abs(Angle)<48.f){
                const float Mark=FMath::Clamp(640+Angle*10.7f,370.f,1070.f);
                Rect(Mark-35,84,70,25,Navy);
                Text(FString::Printf(TEXT("%.0fm"),Dist),Mark,89,.94,Gold,true);
                Text(TEXT("v"),Mark,105,1.22,Gold,true);
            }
        }else{
            Text(FString::Printf(TEXT("%.1fs    /    %s"),M->LastTime,M->Travelled?TEXT("Explorer"):TEXT("Road run")),45,135,1.2,Paper);
            Text(TEXT("Tab    Restart tea run"),45,166,1.01,Grey);
        }
        for(int i=0;i<5;i++)Rect(45+i*50,190,46,3,i<M->Step?Mint:FLinearColor(.12,.19,.218));
    }
    const FString Call=M->MessageTime>0?M->Message:M->Hint;
    if(!Call.IsEmpty()){
        float W,H;GetTextSize(Call,W,H,GEngine->GetMediumFont(),1.23*S);
        Rect(640-W/S*.5f-20,584,W/S+40,42,Navy);Text(Call,640,595,1.23,Gold,true);
    }
    FString Controls=Driving?TEXT("WASD   Drive      SPACE   Brake      E   Park      G   Car      R   Sprint"):
        TEXT("WASD   Walk     SHIFT   Run     E   Interact     4   Car     B   Call     V   Look     M   Guide");
    Rect(26,651,682,42,Navy); Text(Controls,46,663,1.08,Paper);
}
// Exercise the real interaction range at all stops and both vehicle meshes.
void ATownMode::RouteCheck(float Dt)
{
    AuditWait+=FMath::Min(Dt,.12f);
    if(AuditWait<(AuditStep==0?4.8f:1.66f))return;
    AuditWait=0;
    auto Snap=[this](const TCHAR* Name){
        auto File=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("Screenshots")/(FString(Name)+TEXT(".png")));
        FScreenshotRequest::RequestScreenshot(File,false,false);
        UE_LOG(LogTemp,Display,TEXT("LOCAL test %s step %d nearest %d hint %s"),Name,Step,Nearest,*Hint);
    };
    switch(AuditStep++){
        case 0:Snap(TEXT("Cgate"));break;
        case 1:ToggleMenu();Option=2;Snap(TEXT("Settings"));break;
        case 2:Adjust(1);ToggleMenu();MoveTo(Town::At(1182.5,579,1.33),-90);break;
        case 3:Snap(TEXT("Sweets"));Interact();break;
        case 4:MoveTo(Town::At(1173.5,579,1.32),-90);break;
        case 5:Interact();Snap(TEXT("Grocery"));break;
        case 6:Visit(5);break;
        case 7:Snap(TEXT("Plaza"));break;
        case 8:MoveTo(Town::At(1359,881,1.52),0);break;
        case 9:Interact();Snap(TEXT("Milk"));break;
        case 10:Visit(6);break;
        case 11:Interact();Snap(TEXT("Tapri"));break;
        case 12:Visit(4);break;
        case 13:Snap(TEXT("Jgate"));break;
        case 14:MoveTo(Town::At(602,550,1.38),90);break;
        case 15:Interact();Snap(TEXT("Delivery"));break;
        case 16:Visit(3);break;
        case 17:Snap(TEXT("Coupe"));Interact();break;
        case 18:Snap(TEXT("Drive"));break;
        case 19:Garage(1);break;
        case 20:Snap(TEXT("SecondCar"));break;
        case 21:Visit(1);break;
        case 22:Snap(TEXT("Spriha"));break;
        case 23:Visit(2);break;
        case 24:Snap(TEXT("Waterfront"));break;
        default:GEngine->Exec(GetWorld(),TEXT("QUIT"));break;
    }
}
