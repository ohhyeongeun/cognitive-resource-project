module Main (main) where

import qualified Data.ByteString as B
import Engine.Math
import Engine.Mesh
import Engine.Render
import System.Directory (createDirectoryIfMissing)
import System.Environment (getArgs)
import System.Exit (die)
import System.FilePath ((</>))
import System.IO (IOMode(ReadMode), hFileSize, withFile)
import Text.Printf (printf)
import Text.Read (readMaybe)

usage :: String
usage = unlines
  [ "haskell3d frame OUT.ppm [ANGLE_DEG]"
  , "haskell3d sequence OUT_DIR [FRAMES, 1..240]"
  , "haskell3d obj MODEL.obj OUT.ppm [ANGLE_DEG]"
  ]

main :: IO ()
main = do
  args <- getArgs
  case args of
    ["--help"] -> putStr usage
    ["frame",out] -> demo out 32
    ["frame",out,s] -> angle s >>= demo out
    ["obj",input,out] -> loadAndRender input out 30
    ["obj",input,out,s] -> angle s >>= loadAndRender input out
    ["sequence",out] -> animate out 30
    ["sequence",out,s] -> case readMaybe s of
      Just n | n >= 1 && n <= 240 -> animate out n
      _ -> die "Frame count must be an integer from 1 to 240."
    _ -> die usage

angle :: String -> IO Double
angle s = case readMaybe s of
  Just x | finite x && abs x <= 1e8 -> pure x
  _ -> die "Angle must be a finite number within +/- 100000000 degrees."

animate :: FilePath -> Int -> IO ()
animate out frames = do
  createDirectoryIfMissing True out
  mapM_ (\i -> demo (out </> printf "frame-%04d.ppm" i)
                    (fromIntegral i*360/fromIntegral frames)) [0..frames-1]

demo :: FilePath -> Double -> IO ()
demo out a = frame out (map (mapTriangle spin) (cube (RGB 59 199 184)) ++
                        map (mapTriangle satellite) (cube (RGB 252 156 83)) ++ floorMesh)
  where
    t = a*pi/180
    spin p = rotateY t (rotateZ 0.10 p) ^+^ V3 (-0.4) 0.45 0
    satellite p = rotateY (-t*0.8) (rotateX 0.4 (0.44 *^ p)) ^+^ V3 1.54 (-0.20) 0.74

floorMesh :: [Triangle]
floorMesh = concat [tile x z | x <- [-4..3], z <- [-3..4]]
  where
    tile :: Int -> Int -> [Triangle]
    tile x z =
      let a = v x z; b = v x (z+1); c = v (x+1) (z+1); d = v (x+1) z
          rgb = if even (x+z) then RGB 40 55 75 else RGB 53 70 93
      in [Triangle a b c rgb,Triangle a c d rgb]
    v :: Int -> Int -> V3
    v x z = V3 (fromIntegral x) (-0.65) (fromIntegral z)

loadAndRender :: FilePath -> FilePath -> Double -> IO ()
loadAndRender input out a = do
  size <- withFile input ReadMode hFileSize
  if size > 12*1024*1024 then die "OBJ exceeds the 12 MiB CLI limit." else pure ()
  raw <- readFile input
  tris <- either die pure (parseOBJ (RGB 112 169 249) raw)
  let t = a*pi/180
      place p = rotateY t (0.8 *^ p) ^+^ V3 0 0.22 0
  frame out (map (mapTriangle place) (fitMesh tris) ++ floorMesh)

frame :: FilePath -> [Triangle] -> IO ()
frame out tris = do
  cam <- either die pure (camera (V3 3.4 2.65 (-5.8)) (V3 0 0.06 0.30) (V3 0 1 0) 46 0.1 80)
  image <- either die pure (render 880 560 cam (V3 (-0.52) 0.90 (-0.64)) defaultBackground tris)
  B.writeFile out (ppm image)
