using UnrealBuildTool;
public class ShukhobrishtiTarget : TargetRules
{
    public ShukhobrishtiTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_9;
        ExtraModuleNames.Add("Shukhobrishti");
    }
}
