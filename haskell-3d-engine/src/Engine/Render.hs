{-# LANGUAGE BangPatterns #-}
module Engine.Render
  ( RGB(..), Triangle(..), Image, pixels, pixel, render, ppm
  , mapTriangle, defaultBackground
  ) where

import Control.Monad (forM_, when)
import Control.Monad.ST (ST, runST)
import Data.Array.MArray (getElems, newArray, readArray, writeArray)
import Data.Array.ST (STUArray)
import qualified Data.ByteString as B
import qualified Data.ByteString.Char8 as C
import Data.Maybe (fromMaybe)
import Data.Word (Word8)
import Engine.Math

data RGB = RGB !Word8 !Word8 !Word8 deriving (Eq, Show)
data Triangle = Triangle !V3 !V3 !V3 !RGB deriving (Eq, Show)
data Image = Image !Int !Int !B.ByteString deriving (Eq, Show)
pixels :: Image -> B.ByteString
pixels (Image _ _ b) = b
pixel :: Image -> Int -> Int -> Maybe RGB
pixel (Image w h b) x y
  | x < 0 || x >= w || y < 0 || y >= h = Nothing
  | otherwise = let i = 3*(y*w+x) in Just (RGB (B.index b i) (B.index b (i+1)) (B.index b (i+2)))

defaultBackground :: RGB
defaultBackground = RGB 15 22 34
mapTriangle :: (V3 -> V3) -> Triangle -> Triangle
mapTriangle f (Triangle a b c rgb) = Triangle (f a) (f b) (f c) rgb

-- | The light points from the scene toward the source, in world space.
render :: Int -> Int -> Camera -> V3 -> RGB -> [Triangle] -> Either String Image
render w h cam light bg tris
  | w <= 0 || h <= 0 || w > 2048 || h > 2048 = Left "image dimensions must be in 1..2048"
  | otherwise = Right (Image w h (runST (draw w h cam light bg tris)))

newDepth :: Int -> ST s (STUArray s Int Double)
newDepth n = newArray (0,n-1) 0
newRGB :: Int -> ST s (STUArray s Int Word8)
newRGB n = newArray (0,3*n-1) 0
putRGB :: STUArray s Int Word8 -> Int -> RGB -> ST s ()
putRGB rgb i (RGB r g b) = do
  writeArray rgb (3*i) r
  writeArray rgb (3*i+1) g
  writeArray rgb (3*i+2) b

zval :: V3 -> Double
zval (V3 _ _ z) = z
clip :: (V3 -> Double) -> [V3] -> [V3]
clip _ [] = []
clip dist vs@(v0:rest) = concatMap cut (zip vs (rest ++ [v0]))
  where
    cut (a,b) = case (da >= 0, db >= 0) of
      (True,True) -> [b]
      (True,False) -> [mid]
      (False,True) -> [mid,b]
      _ -> []
      where da=dist a; db=dist b; mid=a ^+^ ((da/(da-db)) *^ (b ^-^ a))
fan :: [a] -> [(a,a,a)]
fan (a:b:c:rest) = (a,b,c) : fan (a:c:rest)
fan _ = []

tint :: Double -> RGB -> RGB
tint k (RGB r g b) = RGB (v r) (v g) (v b)
  where v x = round (k*fromIntegral x)

draw :: Int -> Int -> Camera -> V3 -> RGB -> [Triangle] -> ST s B.ByteString
draw w h cam light bg tris = do
  depth <- newDepth (w*h)
  rgb <- newRGB (w*h)
  forM_ [0..w*h-1] (\i -> putRGB rgb i bg)
  forM_ tris $ \(Triangle a b c base) ->
    when (all finiteV [a,b,c]) $
      case unit (cross (b ^-^ a) (c ^-^ a)) of
        Nothing -> pure ()
        Just normal -> do
          let col = tint (0.25+0.75*max 0 (min 1 (dot normal lightDir))) base
              vertices = map (worldToView cam) [a,b,c]
          when (all finiteV vertices) $ do
            let clipped = foldl (flip clip) vertices planes
            forM_ (fan clipped) $ \(p,q,r) ->
              raster w h depth rgb col (project p) (project q) (project r)
  B.pack <$> getElems rgb
  where
    lightDir = fromMaybe (V3 0 0 (-1)) (unit light)
    (near,far) = cameraPlanes cam
    sy = tan (cameraFov cam/2)
    sx = sy * fromIntegral w / fromIntegral h
    planes = [\v -> zval v-near, \v -> far-zval v
             ,\(V3 x _ z) -> sx*z+x, \(V3 x _ z) -> sx*z-x
             ,\(V3 _ y z) -> sy*z+y, \(V3 _ y z) -> sy*z-y]
    project (V3 x y z) = P ((x/z/sx+1)*fromIntegral w/2) ((1-y/z/sy)*fromIntegral h/2) (1/z)

data P = P !Double !Double !Double
edge :: P -> P -> Double -> Double -> Double
edge (P ax ay _) (P bx by _) x y = (bx-ax)*(y-ay)-(by-ay)*(x-ax)
raster :: Int -> Int -> STUArray s Int Double -> STUArray s Int Word8 -> RGB -> P -> P -> P -> ST s ()
raster w h depth rgb col a@(P ax ay az) b@(P bx by bz) c@(P cx cy cz)
  | not (all finite [ax,ay,az,bx,by,bz,cx,cy,cz,area]) || abs area < 1e-10 = pure ()
  | otherwise = forM_ [ymin..ymax] $ \iy -> forM_ [xmin..xmax] $ \ix -> do
      let !x = fromIntegral ix+0.5
          !y = fromIntegral iy+0.5
          !wa = edge b c x y / area
          !wb = edge c a x y / area
          !wc = edge a b x y / area
      when (min wa (min wb wc) >= -1e-10) $ do
        let !iz = wa*az+wb*bz+wc*cz
            !i = iy*w+ix
        before <- readArray depth i
        when (iz > before) $ do
          writeArray depth i iz
          putRGB rgb i col
  where
    area = edge a b cx cy
    xmin = max 0 (floor (minimum [ax,bx,cx]))
    xmax = min (w-1) (ceiling (maximum [ax,bx,cx])-1)
    ymin = max 0 (floor (minimum [ay,by,cy]))
    ymax = min (h-1) (ceiling (maximum [ay,by,cy])-1)

-- | Binary Netpbm P6; no platform graphics API is required.
ppm :: Image -> B.ByteString
ppm (Image w h b) = C.pack ("P6\n"++show w++" "++show h++"\n255\n") <> b
