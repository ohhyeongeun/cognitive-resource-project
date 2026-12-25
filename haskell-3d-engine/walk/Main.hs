{-# LANGUAGE ForeignFunctionInterface #-}
module Main (main) where

import Control.Concurrent (threadDelay)
import Control.Exception (finally)
import Control.Monad (unless,when)
import qualified Data.ByteString as B
import Engine.FirstPerson
import Engine.Math
import Engine.Render
import Foreign.C.String (CString,peekCString)
import Foreign.C.Types (CInt(..))
import Foreign.Marshal.Alloc (alloca)
import Foreign.Ptr (Ptr)
import Foreign.Storable (peek)
import GHC.Clock (getMonotonicTimeNSec)
import System.Environment (getArgs)
import System.Exit (die)

foreign import ccall unsafe "walk_open" openWindow :: CInt -> CInt -> CInt -> IO CInt
foreign import ccall unsafe "walk_close" closeWindow :: IO ()
foreign import ccall unsafe "walk_error" errorText :: IO CString
foreign import ccall unsafe "walk_poll" poll :: Ptr CInt -> Ptr CInt -> Ptr CInt -> Ptr CInt -> IO CInt
foreign import ccall unsafe "walk_show" showFrame :: CString -> CInt -> CInt -> IO CInt

width,height :: Int
width = 352
height = 224

main :: IO ()
main = do
  args <- getArgs
  case args of
    [] -> start False
    ["--smoke"] -> start True
    ["--frame",out] -> preview out
    _ -> die "Usage: haskell3d-walk [--smoke | --frame OUT.ppm]"

picture :: Player -> Double -> Either String Image
picture p t = do
  cam <- walkCamera p
  render width height cam (V3 (-0.40) 0.86 (-0.28)) (RGB 24 40 54) (galleryScene t)

preview :: FilePath -> IO ()
preview out = either die (B.writeFile out . ppm) (picture spawn 0)

started :: IO ()
started = errorText >>= peekCString >>= die

start :: Bool -> IO ()
start smoke = finally run closeWindow
  where
    run = do
      rc <- openWindow (fromIntegral width) (fromIntegral height) (if smoke then 1 else 0)
      when (rc < 0) started
      now <- tick
      loop now now spawn (if smoke then 12 else -1) 0

tick :: IO Double
tick = (/1e9) . fromIntegral <$> getMonotonicTimeNSec

events :: IO (Bool, WalkInput)
events = alloca $ \f -> alloca $ \s -> alloca $ \x -> alloca $ \y -> do
  done <- (/=0) <$> poll f s x y
  inp <- WalkInput <$> val f <*> val s <*> val x <*> val y
  pure (done,inp)
  where val = fmap realToFrac . peek

loop :: Double -> Double -> Player -> Int -> Int -> IO ()
loop begin prev p remaining frames = do
  frameTime <- tick
  (quit, live) <- events
  unless quit $ do
    let smoke = remaining > 0
        input = if smoke then WalkInput 1 0 7 (-2) else live
        dt = if smoke then 1/30 else frameTime-prev
        next = stepPlayer galleryWalls dt input p
    img <- either die pure (picture next (frameTime-begin))
    rc <- B.useAsCString (pixels img) $ \b -> showFrame b (fromIntegral width) (fromIntegral height)
    when (rc < 0) started
    now <- tick
    if remaining == 1
       then do
         when (next == spawn) (die "smoke did not move camera")
         putStrLn ("SDL smoke: "++show (frames+1)++" frames; final pose "++show next
                   ++"; elapsed "++show (now-begin)++" s")
       else do
         let idle :: Int
             idle = max 0 (floor ((1/60 - (now-frameTime))*1e6))
         when (not smoke && idle > 0) (threadDelay idle)
         loop begin frameTime next (if smoke then remaining-1 else -1) (if smoke then frames+1 else 0)
