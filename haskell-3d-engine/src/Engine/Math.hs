module Engine.Math
  ( V3(..), (^+^), (^-^), (*^), dot, cross, norm, unit, finite, finiteV
  , rotateX, rotateY, rotateZ, Camera, camera, defaultCamera, cameraPlanes, cameraFov
  , worldToView
  ) where

data V3 = V3 !Double !Double !Double deriving (Eq, Show)

infixl 6 ^+^, ^-^
infixr 7 *^
(^+^), (^-^) :: V3 -> V3 -> V3
V3 a b c ^+^ V3 x y z = V3 (a+x) (b+y) (c+z)
V3 a b c ^-^ V3 x y z = V3 (a-x) (b-y) (c-z)
(*^) :: Double -> V3 -> V3
n *^ V3 x y z = V3 (n*x) (n*y) (n*z)

dot :: V3 -> V3 -> Double
dot (V3 x y z) (V3 a b c) = x*a+y*b+z*c
cross :: V3 -> V3 -> V3
cross (V3 x y z) (V3 a b c) = V3 (y*c-z*b) (z*a-x*c) (x*b-y*a)
norm :: V3 -> Double
norm x = sqrt (dot x x)
unit :: V3 -> Maybe V3
unit v | n > 1e-12 && finite n = Just ((1/n) *^ v)
       | otherwise = Nothing
  where n = norm v
finite :: Double -> Bool
finite x = not (isInfinite x || isNaN x)
finiteV :: V3 -> Bool
finiteV (V3 x y z) = all finite [x,y,z]

rotateX, rotateY, rotateZ :: Double -> V3 -> V3
rotateX a (V3 x y z) = V3 x (y*cos a-z*sin a) (y*sin a+z*cos a)
rotateY a (V3 x y z) = V3 (x*cos a+z*sin a) y (z*cos a-x*sin a)
rotateZ a (V3 x y z) = V3 (x*cos a-y*sin a) (x*sin a+y*cos a) z

data Camera = Camera !V3 !V3 !V3 !V3 !Double !Double !Double

-- | Eye, target and up hint in world coordinates; FOV in degrees, then near/far.
camera :: V3 -> V3 -> V3 -> Double -> Double -> Double -> Either String Camera
camera eye target up fov near far
  | not (all finiteV [eye,target,up] && all finite [fov,near,far]) = Left "non-finite camera"
  | near < 1e-6 || far <= near || fov <= 1 || fov >= 179 = Left "invalid FOV or clip planes"
  | otherwise = case unit (target ^-^ eye) of
      Nothing -> Left "eye and target coincide"
      Just f -> case unit (cross up f) of
        Nothing -> Left "up is parallel to the view direction"
        Just r -> Right (Camera eye r (cross f r) f (fov*pi/180) near far)

defaultCamera :: Camera
defaultCamera = Camera (V3 0 0 0) (V3 1 0 0) (V3 0 1 0) (V3 0 0 1) (58*pi/180) 0.1 100

cameraPlanes :: Camera -> (Double,Double)
cameraPlanes (Camera _ _ _ _ _ n f) = (n,f)
cameraFov :: Camera -> Double
cameraFov (Camera _ _ _ _ f _ _) = f
worldToView :: Camera -> V3 -> V3
worldToView (Camera eye r u f _ _ _) p =
  let v = p ^-^ eye in V3 (dot r v) (dot u v) (dot f v)
