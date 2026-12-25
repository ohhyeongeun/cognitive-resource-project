{-# LANGUAGE BangPatterns #-}
module Engine.FirstPerson
 (Player(..), WalkInput(..), Obstacle, obstacle, spawn, blocked, stepPlayer
 , walkCamera, galleryWalls, galleryScene) where

import Engine.Math
import Engine.Mesh (cube)
import Engine.Render

data Player = Player { worldX :: !Double, worldZ :: !Double
                     , yaw :: !Double, pitch :: !Double } deriving (Eq, Show)
data WalkInput = WalkInput { forward :: !Double, strafe :: !Double
                           , lookX :: !Double, lookY :: !Double } deriving (Eq, Show)
data Obstacle = Obstacle !Double !Double !Double !Double

obstacle :: Double -> Double -> Double -> Double -> Obstacle
obstacle x1 x2 z1 z2 = Obstacle (min x1 x2) (max x1 x2) (min z1 z2) (max z1 z2)

spawn :: Player
spawn = Player (-2.4) 1.6 0.20 0

radius :: Double
radius = 0.24

clamp :: Double -> Double -> Double -> Double
clamp lo hi = max lo . min hi
valid :: Double -> Double
valid a | finite a = a | otherwise = 0

-- | Disk vs XZ rectangle; the disk stays upright and at a fixed eye height.
blocked :: [Obstacle] -> Double -> Double -> Bool
blocked walls x z = not (finite x && finite z) || any intersects walls
  where intersects (Obstacle l r n f) =
          let dx=x-clamp l r x; dz=z-clamp n f z
          in dx*dx+dz*dz <= radius*radius

stepPlayer :: [Obstacle] -> Double -> WalkInput -> Player -> Player
stepPlayer walls dt input p = go moves (p {yaw = heading, pitch = tilt})
  where
    seconds = clamp 0 0.1 (valid dt)
    heading0 = yaw p + 0.0028 * clamp (-10000) 10000 (valid (lookX input))
    heading = atan2 (sin heading0) (cos heading0)
    tilt = clamp (-1.43) 1.43 (pitch p - 0.0028 * clamp (-10000) 10000 (valid (lookY input)))
    f = clamp (-1) 1 (valid (forward input))
    s = clamp (-1) 1 (valid (strafe input))
    distance = seconds * 3.1 / max 1 (sqrt (f*f+s*s))
    dx = distance * (f*sin heading + s*cos heading)
    dz = distance * (f*cos heading - s*sin heading)
    moves :: Int
    moves = max 1 (ceiling (sqrt (dx*dx+dz*dz)/0.075))
    tx = dx / fromIntegral moves
    tz = dz / fromIntegral moves
    go 0 !v = v
    go n !v = let x=worldX v; z=worldZ v
                  x' = if blocked walls (x+tx) z then x else x+tx
                  z' = if blocked walls x' (z+tz) then z else z+tz
              in go (n-1) (v {worldX=x',worldZ=z'})

walkCamera :: Player -> Either String Camera
walkCamera p = camera eye (eye ^+^ direction) (V3 0 1 0) 66 0.045 34
  where
    eye = V3 (worldX p) 1.58 (worldZ p)
    a=yaw p; b=pitch p
    direction = V3 (sin a*cos b) (sin b) (cos a*cos b)

data Solid = Solid !Double !Double !Double !Double !Double !RGB

solids :: [Solid]
solids =
  [ Solid (-5.6) (-5.32) 0 14 3.3 (RGB 67 93 110)
  , Solid 5.32 5.6 0 14 3.3 (RGB 64 91 104)
  , Solid (-5.6) 5.6 (-0.24) 0 3.3 (RGB 75 106 115)
  , Solid (-5.6) 5.6 13.7 14 3.3 (RGB 72 102 110)
  , Solid (-5.32) (-1.08) 6.45 6.78 2.8 (RGB 66 115 113)
  , Solid 1.08 5.32 6.45 6.78 2.8 (RGB 66 115 113)
  , Solid (-1.1) 0.15 3.0 4.45 0.55 (RGB 85 83 112)
  , Solid 1.3 3.05 9.1 10.8 0.72 (RGB 74 105 117)
  , Solid (-3.7) (-2.55) 9.9 11.1 1.1 (RGB 96 76 118)
  ]

galleryWalls :: [Obstacle]
galleryWalls = [obstacle l r n f | Solid l r n f _ _ <- solids]

box :: V3 -> V3 -> RGB -> [Triangle]
box (V3 l bot n) (V3 r top f) rgb = map (mapTriangle change) (cube rgb)
  where change (V3 x y z) =
          V3 (l+(x+1)*(r-l)/2) (bot+(y+1)*(top-bot)/2) (n+(z+1)*(f-n)/2)

quad :: V3 -> V3 -> V3 -> V3 -> RGB -> [Triangle]
quad a b c d col = [Triangle a b c col,Triangle a c d col]

galleryScene :: Double -> [Triangle]
galleryScene seconds = staticScene ++ map (mapTriangle spin) (cube (RGB 241 167 83))
  where
    t=valid seconds
    spin p = rotateY (0.65*t) (rotateZ 0.28 (0.42 *^ p)) ^+^ V3 2.175 1.45 9.95

staticScene :: [Triangle]
staticScene = walls ++ floorTiles ++ doorway ++ exhibit
  where
    walls = concat [box (V3 l 0 n) (V3 r h f) col | Solid l r n f h col <- solids]
    floorTiles = concat [tile x z | x<-[-5::Int ..5],z<-[0::Int ..13]]
    tile i j =
      let x=fromIntegral i; z=fromIntegral j
          col=if even (i+j) then RGB 48 61 70 else RGB 57 71 77
      in quad (V3 x 0 z) (V3 x 0 (z+1)) (V3 (x+1) 0 (z+1)) (V3 (x+1) 0 z) col
    doorway = concat
      [ box (V3 x 0 6.38) (V3 (x+0.12) 2.94 6.82) (RGB 100 207 172)
      | x <- [-1.2,1.08]
      ] ++ box (V3 (-1.2) 2.83 6.38) (V3 1.2 2.94 6.82) (RGB 100 207 172)
    exhibit = box (V3 (-0.88) 0.55 3.26) (V3 (-0.07) 1.42 4.19) (RGB 145 125 237)
              ++ box (V3 (-3.47) 1.1 10.18) (V3 (-2.79) 1.76 10.85) (RGB 70 193 208)
