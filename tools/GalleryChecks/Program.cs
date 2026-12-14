using System;
using System.IO;
using System.Text.Json;
using Gallery.Logic;
using Gallery.Model;

var plan = JsonSerializer.Deserialize<Exhibition>(File.ReadAllText("unity/Exhibition.json"),
    new JsonSerializerOptions { IncludeFields=true });
void Require(bool condition,string message)
{
    if (!condition) throw new Exception(message);
}
Require(plan.works.Length>0 && plan.bays.Length>0,"Exhibition must have a hall and works");
Require(plan.eyeHeight>0 && plan.clearance>0,"Missing visitor dimensions");
foreach (var block in plan.blocks)
{
    Require(!Installation.Walkable(plan,block.x+block.w/2+plan.clearance*.95f,block.z),
        "Visitor clearance " + block.type);
}
foreach (var art in plan.works)
{
    var layers = Installation.Frame(art);
    Require(layers[0].Width>art.w && layers[^1].Height>=art.h,"Frame clearance");
    var (w,h) = Installation.Fit(art,1200,900);
    Require(w<=art.w+.00001 && h<=art.h+.00001 && Math.Abs(w/h-4f/3)<.0001,"Aspect ratio");
    Require(Installation.Walkable(plan,art.x,art.z+art.facing*2),"Viewing position "+art.id);
    Require(!Installation.Walkable(plan,art.x,art.z-art.facing*.3f),"Wall collision");
    Require(File.Exists("public/"+art.image),"Missing artwork "+art.id);
}
Console.WriteLine($"Gallery.Logic passed for {plan.works.Length} installations.");

var narration = new Narration();
var sample = new Work { guide = new[] { "A", "B" }, story = new[] { "C" }, answer = new[] { "D" } };
narration.Start(sample,"guide");
narration.Pause();
Require(!narration.Advance() && narration.Caption=="A","Pause");
narration.Pause();
Require(narration.Advance() && narration.Caption=="B","Resume");
Require(!narration.Advance() && !narration.Playing && narration.Caption=="B","End");
narration.Start(sample,"guide");
narration.Seek(1);
narration.Seek(99);
Require(narration.Playing && narration.Caption=="B","Seek");
narration.Start(sample,"answer");
Require(narration.Caption=="D","Question");
narration.Stop();
Require(!narration.Playing && narration.Caption=="","Exit");
