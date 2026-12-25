module Main (main) where

import Control.Monad (unless)
import qualified Data.ByteString as B
import qualified Data.ByteString.Char8 as C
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
        ]
  mapM_ (\(name,ok) -> unless ok (die ("FAIL: "++name)) >> putStrLn ("OK: "++name)) tests
  putStrLn (show (length tests)++" tests passed")
