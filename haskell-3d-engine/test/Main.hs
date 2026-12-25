module Main (main) where

import Control.Monad (unless)
import qualified Data.ByteString as B
import qualified Data.ByteString.Char8 as C
import qualified Engine.FirstPerson as FP
import Engine.Math
import Engine.Mesh
import Engine.Render
import System.Exit (die)

main :: IO ()
main = do
  let red = RGB 240 0 0
      blue = RGB 0 0 220
      tri z rgb = Triangle (V3 (-0.7) (-0.7) z) (V3 0 0.7 z) (V3 0.7 (-0.7) z) rgb
      draw = either error id . render 64 48 defaultCamera (V3 0 0 (-1)) defaultBackground
      empty = draw []
      near = tri 2 red
      far = tri 4 blue
      depthsA = draw [near,far]
      depthsB = draw [far,near]
      crossing = Triangle (V3 (-0.7) (-0.7) 0.05) (V3 0 0.6 1) (V3 0.5 (-0.5) 1) red
      outside = Triangle (V3 3 0 1) (V3 4 1 1) (V3 4 (-1) 1) red
      partialSide = Triangle (V3 (-2) (-0.7) 1) (V3 0 0.6 1) (V3 0.6 (-0.6) 1) red
      degenerate = Triangle (V3 0 0 2) (V3 0 0 2) (V3 0 0 3) red
      obj = unlines ["v -1 0 0","v 1 0 0","v 1 1 0","v -1 1 0","f -4/1 -3/2 -2/3 -1/4 # quad"]
      zOf (V3 _ _ z) = z
      close x y = abs (x-y) < 1e-9
      walk = FP.WalkInput 1 0 0 0
      origin = FP.Player 0 0 0 0
      diag = FP.stepPlayer [] 0.1 (FP.WalkInput 1 1 0 0) origin
      sideways = FP.stepPlayer [] 0.1 (FP.WalkInput 0 1 0 0) origin
      turned = FP.stepPlayer [] 0.1 walk (origin {FP.yaw = pi/2})
      wall = FP.obstacle (-8) 8 1 1.018
      repeated ws input = (!! 30) . iterate (FP.stepPlayer ws 0.1 input)
      stopped = repeated [wall] walk origin
      slide = repeated [wall] (FP.WalkInput 1 0.35 0 0) origin
      corridor = repeated FP.galleryWalls walk (FP.Player 0 5 0 0)
      blindWall = repeated FP.galleryWalls walk (FP.Player 2.7 4 0 0)
      extreme = FP.stepPlayer [] 0 (FP.WalkInput 0 0 0 (-10000)) origin
      tests =
        [ ("cross product", cross (V3 1 0 0) (V3 0 1 0) == V3 0 0 1)
        , ("rotation preserves length", close (norm (rotateY 0.42 (V3 3 4 0))) 5)
        , ("look-at positive Z", either (const False) (\c -> close (zOf (worldToView c (V3 0 0 0))) 3)
              (camera (V3 0 0 (-3)) (V3 0 0 0) (V3 0 1 0) 50 0.1 100))
        , ("parallel up rejected", either (const True) (const False)
              (camera (V3 0 0 0) (V3 0 0 1) (V3 0 0 2) 50 0.1 100))
        , ("depth independent of draw order", depthsA == depthsB && pixel depthsA 32 24 == Just red)
        , ("depth varies across tilted triangle", let surface = Triangle (V3 (-1.0) (-0.9) 0.9) (V3 0 1.8 2.5) (V3 4.8 (-3.6) 5.0) red
                                                    in case (pixel (draw [tri 2 blue,surface]) 27 26,pixel (draw [tri 2 blue,surface]) 37 26) of
                                                         (Just (RGB r 0 0),Just (RGB 0 0 b)) -> r > 0 && b > 0
                                                         _ -> False)
        , ("near-plane crossing remains visible", draw [crossing] /= empty)
        , ("behind camera culled", draw [tri (-2) red] == empty)
        , ("finite far plane", draw [tri 101 red] == empty)
        , ("outside side planes", draw [outside] == empty)
        , ("partial side clipping", draw [partialSide] /= empty)
        , ("zero-area triangle skipped", draw [degenerate] == empty)
        , ("OBJ quad and negative slash indices", either (const False) ((==2) . length) (parseOBJ red obj))
        , ("OBJ bad index rejected", either (const True) (const False) (parseOBJ red (obj++"f 0 99 1\n")))
        , ("OBJ fitting centered", case fitMesh [tri 6 red] of [Triangle (V3 x _ z) _ _ _] -> close x (-1) && close z 0; _ -> False)
        , ("binary PPM shape", C.pack "P6\n64 48\n255\n" `B.isPrefixOf` ppm empty && B.length (pixels empty) == 3*64*48)
        , ("first-person forward +Z", close (FP.worldZ (FP.stepPlayer [] 0.1 walk origin)) 0.31)
        , ("first-person strafe +X", close (FP.worldX sideways) 0.31 && close (FP.worldZ sideways) 0)
        , ("first-person yaw rotates walking", close (FP.worldX turned) 0.31 && close (FP.worldZ turned) 0)
        , ("no diagonal speed boost", close (sqrt (FP.worldX diag ** 2 + FP.worldZ diag ** 2)) 0.31)
        , ("pitch clamps and leaves a valid camera", FP.pitch extreme == 1.43 &&
              either (const False) (const True) (FP.walkCamera extreme))
        , ("thin wall stops player disk", FP.worldZ stopped > 0.6 && FP.worldZ stopped < 0.77)
        , ("diagonal movement slides along wall", FP.worldX slide > 2 && FP.worldZ slide < 0.77)
        , ("doorway connects two rooms", FP.worldZ corridor > 7)
        , ("solid partition cannot be entered", FP.worldZ blindWall < 6.22)
        , ("invalid timestep cannot advance player", FP.stepPlayer [] (0/0) walk origin == origin)
        ]
  mapM_ (\(name,ok) -> unless ok (die ("FAIL: "++name)) >> putStrLn ("OK: "++name)) tests
  putStrLn (show (length tests)++" tests passed")
