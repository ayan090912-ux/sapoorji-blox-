using UnrealBuildTool;
public class Shukhobrishti : ModuleRules
{
    public Shukhobrishti(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput", "ChaosVehicles", "CinematicCamera", "LevelSequence", "MovieScene" });
    }
}
