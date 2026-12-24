using UnrealBuildTool;
public class ShukhobrishtiEditorTarget : TargetRules
{
    public ShukhobrishtiEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_9;
        ExtraModuleNames.Add("Shukhobrishti");
    }
}
