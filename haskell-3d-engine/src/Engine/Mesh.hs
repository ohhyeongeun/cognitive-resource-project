module Engine.Mesh (cube, parseOBJ, fitMesh) where

import Data.Foldable (foldlM)
import qualified Data.Sequence as S
import Engine.Math
import Engine.Render
import Text.Read (readMaybe)

cube :: RGB -> [Triangle]
cube color = concatMap face faces
  where
    v x y z = V3 x y z
    a=v (-1) (-1) (-1); b=v 1 (-1) (-1); c=v 1 1 (-1); d=v (-1) 1 (-1)
    e=v (-1) (-1) 1;   f=v 1 (-1) 1;   g=v 1 1 1;   h=v (-1) 1 1
    faces=[(a,d,c,b),(e,f,g,h),(a,e,h,d),(b,c,g,f),(d,h,g,c),(a,b,f,e)]
    face (p,q,r,s) = [Triangle p q r color,Triangle p r s color]

-- | OBJ positions and face indices. Polygons must be convex; smooth normals,
-- | texture coordinates, MTL, free-form surfaces and external files are ignored.
parseOBJ :: RGB -> String -> Either String [Triangle]
parseOBJ color input = do
  (_,out) <- foldlM step (S.empty,[]) (zip [1::Int ..] (lines input))
  if null out then Left "OBJ contains no faces" else Right (reverse out)
  where
    step (vertices,out) (row,line) = case words (takeWhile (/='#') line) of
      ("v":x:y:z:_) -> case traverse readMaybe [x,y,z] of
        Just [a,b,c] | finiteV (V3 a b c) && all ((<= 1e100) . abs) [a,b,c] ->
          Right (vertices S.|> V3 a b c,out)
        _ -> bad row "invalid vertex"
      ("v":_) -> bad row "vertex needs x y z"
      ("f":face) -> do
        vs <- traverse (lookupV row vertices) face
        case vs of
          a:b:c:rest -> Right (vertices, reverse (fan a b c rest) ++ out)
          _ -> bad row "face needs at least three vertices"
      _ -> Right (vertices,out)
    fan a b c [] = [Triangle a b c color]
    fan a b c (d:ds) = Triangle a b c color:fan a c d ds
    lookupV row vs token = do
      i <- maybe (bad row "invalid face index") Right (readMaybe (takeWhile (/='/') token) :: Maybe Integer)
      let n = toInteger (S.length vs)
          ix = if i > 0 then i-1 else n+i
      if i == 0 || ix < 0 || ix >= n then bad row "face index out of bounds"
        else maybe (bad row "missing face vertex") Right (S.lookup (fromInteger ix) vs)
    bad row msg = Left ("OBJ line "++show row++": "++msg)

fitMesh :: [Triangle] -> [Triangle]
fitMesh [] = []
fitMesh tris = map (mapTriangle fit) tris
  where
    vs = concatMap (\(Triangle a b c _) -> [a,b,c]) tris
    minV (V3 x y z) (V3 a b c) = V3 (min x a) (min y b) (min z c)
    maxV (V3 x y z) (V3 a b c) = V3 (max x a) (max y b) (max z c)
    lo = foldl1 minV vs
    hi = foldl1 maxV vs
    center = 0.5 *^ (lo ^+^ hi)
    V3 dx dy dz = hi ^-^ lo
    spanV = max 1e-12 (maximum [dx,dy,dz])
    fit p = (2/spanV) *^ (p ^-^ center)
