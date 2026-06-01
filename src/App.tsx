/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Clock, History, Camera as CameraIcon, RotateCw, Download, Share2, Sparkles, Wand2, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ERAS } from './constants.ts';

type AppState = 'HOME' | 'CAPTURE' | 'SELECT_ERA' | 'GENERATING' | 'RESULT';

export default function App() {
  const [state, setState] = useState<AppState>('HOME');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedEra, setSelectedEra] = useState<typeof ERAS[0] | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [description, setDescription] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Start camera when entering CAPTURE state
  useEffect(() => {
    if (state === 'CAPTURE') {
      startCamera();
    } else {
      stopCamera();
    }
  }, [state]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Could not access camera. Please check permissions.');
      setState('HOME');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (context) {
        // Capture square crop
        const size = Math.min(video.videoWidth, video.videoHeight);
        canvas.width = size;
        canvas.height = size;
        const xOffset = (video.videoWidth - size) / 2;
        const yOffset = (video.videoHeight - size) / 2;
        
        context.drawImage(video, xOffset, yOffset, size, size, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedImage(dataUrl);
        setState('SELECT_ERA');
      }
    }
  };

  const handleTimeTravel = async () => {
    if (!capturedImage || !selectedEra) return;

    setIsLoading(true);
    setState('GENERATING');
    setError(null);

    try {
      const response = await fetch('/api/time-travel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: capturedImage,
          era: selectedEra.name,
          prompt: selectedEra.prompt,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to travel through time');

      setResultImage(data.imageUrl);
      setDescription(data.description);
      setState('RESULT');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'The temporal rift closed unexpectedly. Please try again.');
      setState('SELECT_ERA');
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setCapturedImage(null);
    setSelectedEra(null);
    setResultImage(null);
    setDescription('');
    setError(null);
    setState('HOME');
  };

  const downloadImage = () => {
    if (resultImage) {
      const link = document.createElement('a');
      link.href = resultImage;
      link.download = `chronosbooth-${selectedEra?.id || 'time-travel'}.png`;
      link.click();
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans overflow-x-hidden selection:bg-orange-500 selection:text-white">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-500/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10" />
      </div>

      <header className="relative z-10 p-6 flex justify-between items-center bg-black/40 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={reset}>
          <div className="p-2 bg-gradient-to-br from-blue-500 to-orange-500 rounded-xl shadow-lg shadow-orange-500/20 group-hover:scale-110 transition-transform duration-300">
            <Clock className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-display font-medium tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent italic">
            ChronosBooth
          </h1>
        </div>
        {state !== 'HOME' && (
          <button 
            onClick={reset}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-sm font-medium"
          >
            <RotateCw className="w-4 h-4" />
            <span>Reset Rift</span>
          </button>
        )}
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {state === 'HOME' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center text-center py-20"
            >
              <div className="relative mb-8">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                  className="absolute -inset-10 bg-gradient-to-r from-blue-500/20 via-transparent to-orange-500/20 rounded-full blur-2xl"
                />
                <div className="p-8 bg-white/5 rounded-[40px] border border-white/10 backdrop-blur-2xl shadow-2xl">
                  <CameraIcon className="w-24 h-24 text-white/40" />
                </div>
              </div>
              <h2 className="text-6xl md:text-8xl font-display font-medium mb-6 leading-tight tracking-tighter">
                Rewrite Your <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-orange-400 italic">History</span>
              </h2>
              <p className="text-white/60 text-xl max-w-2xl mb-12 font-light leading-relaxed">
                Step into the temporal rift. Capture your likeness and let our artificial consciousness transport you to any era in human existence.
              </p>
              <button 
                onClick={() => setState('CAPTURE')}
                className="group relative px-10 py-5 bg-white text-black rounded-full font-bold text-lg overflow-hidden transition-all hover:scale-105 active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-orange-500 opacity-0 group-hover:opacity-10 transition-opacity" />
                <span className="relative flex items-center gap-3">
                  Open Temporal Gate <Wand2 className="w-6 h-6" />
                </span>
              </button>
            </motion.div>
          )}

          {state === 'CAPTURE' && (
            <motion.div 
              key="capture"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="max-w-4xl mx-auto"
            >
              <div className="relative aspect-square md:aspect-video bg-white/5 rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className="w-full h-full object-cover grayscale-[0.2]"
                />
                <div className="absolute inset-0 border-4 border-dashed border-white/10 pointer-events-none rounded-3xl m-8" />
                
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-4">
                  <button 
                    onClick={capturePhoto}
                    className="p-8 bg-white text-black rounded-full shadow-2xl transition-all hover:scale-110 active:scale-90 border-8 border-white/20"
                  >
                    <Camera className="w-10 h-10" />
                  </button>
                </div>

                <div className="absolute top-6 left-6 right-6 flex justify-between items-center">
                  <div className="px-4 py-2 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-xs font-mono tracking-widest text-white/60 uppercase">
                    Scanner Active
                  </div>
                  <button 
                    onClick={() => setState('HOME')}
                    className="p-2 bg-black/60 backdrop-blur-md rounded-full border border-white/10 text-white hover:bg-white/10 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <p className="mt-8 text-center text-white/40 font-mono text-sm uppercase tracking-widest flex items-center justify-center gap-3">
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                Synchronizing Likeness Interface
              </p>
              <canvas ref={canvasRef} className="hidden" />
            </motion.div>
          )}

          {state === 'SELECT_ERA' && (
            <motion.div 
              key="select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
            >
              <div className="flex flex-col items-center text-center gap-4">
                <h2 className="text-4xl font-display font-medium">Select Your Destination</h2>
                <p className="text-white/40 max-w-xl">Choose a period in history to travel to. Each ERA offers a unique transformation of your scanned likeness.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ERAS.map((era) => (
                  <motion.div
                    key={era.id}
                    whileHover={{ y: -10 }}
                    onClick={() => setSelectedEra(era)}
                    className={`relative cursor-pointer rounded-3xl overflow-hidden border-2 transition-all group ${
                      selectedEra?.id === era.id ? 'border-orange-500 shadow-lg shadow-orange-500/20' : 'border-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="aspect-square relative">
                      <img 
                        src={era.image} 
                        alt={era.name} 
                        className="w-full h-full object-cover opacity-50 group-hover:opacity-70 transition-opacity"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                      <div className="absolute bottom-6 left-6 right-6">
                        <h3 className="text-2xl font-display font-medium mb-1">{era.name}</h3>
                        <p className="text-white/60 text-sm">{era.description}</p>
                      </div>
                    </div>
                    {selectedEra?.id === era.id && (
                      <motion.div 
                        layoutId="active-era"
                        className="absolute top-4 right-4 bg-orange-500 p-2 rounded-full"
                      >
                        <Clock className="w-4 h-4 text-white" />
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </div>

              <div className="flex justify-center gap-6 pt-12">
                <button 
                  onClick={() => setState('CAPTURE')}
                  className="flex items-center gap-3 px-8 py-4 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-all font-medium"
                >
                  <ArrowLeft className="w-5 h-5" /> Retake Scan
                </button>
                <button 
                  disabled={!selectedEra}
                  onClick={handleTimeTravel}
                  className="group relative flex items-center gap-3 px-10 py-4 bg-white text-black rounded-full font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
                >
                  <span className="relative z-10">Initiate Travel</span>
                  <Wand2 className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                </button>
              </div>
            </motion.div>
          )}

          {state === 'GENERATING' && (
            <motion.div 
              key="generating"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 gap-12"
            >
              <div className="relative">
                <motion.div 
                  animate={{ 
                    rotate: 360,
                    scale: [1, 1.1, 1],
                  }}
                  transition={{ 
                    rotate: { duration: 10, repeat: Infinity, ease: 'linear' },
                    scale: { duration: 2, repeat: Infinity, ease: 'easeInOut' }
                  }}
                  className="w-48 h-48 border-4 border-blue-500/20 rounded-full flex items-center justify-center"
                />
                <motion.div 
                  animate={{ rotate: -360 }}
                  transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0 border-b-4 border-orange-500 rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-12 h-12 text-white animate-pulse" />
                </div>
              </div>
              <div className="text-center space-y-4">
                <h2 className="text-4xl font-display font-medium tracking-tight">Accessing the Temporal Stream</h2>
                <div className="space-y-2">
                  <p className="text-white/40 font-mono text-sm animate-pulse uppercase tracking-[0.2em]">CALIBRATING ATOMIC STRUCTURE</p>
                  <div className="w-64 h-1 bg-white/5 rounded-full mx-auto overflow-hidden">
                    <motion.div 
                      animate={{ x: [-256, 256] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                      className="w-full h-full bg-gradient-to-r from-blue-500 via-white to-orange-500"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {state === 'RESULT' && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-6xl mx-auto"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                <div className="relative group">
                  <div className="absolute -inset-4 bg-gradient-to-r from-blue-500 to-orange-500 rounded-[40px] blur-2xl opacity-20 group-hover:opacity-40 transition-opacity" />
                  <div className="relative aspect-square bg-[#111] rounded-[32px] overflow-hidden border border-white/10 shadow-2xl">
                    <img 
                      src={resultImage || ''} 
                      alt="Travel Result" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-8">
                  <div>
                    <span className="inline-block px-4 py-2 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 text-sm font-bold uppercase tracking-widest mb-4">
                      Travel Document #{Math.floor(Math.random() * 99999).toString().padStart(5, '0')}
                    </span>
                    <h2 className="text-5xl font-display font-medium mb-4 leading-tight italic">
                      A Memory From <br /> <span className="text-blue-400">{selectedEra?.name}</span>
                    </h2>
                    <p className="text-white/60 text-lg leading-relaxed font-light">
                      {description || "The artificial consciousness has perfectly integrated your physical signature into the historical stream. Your likeness has been preserved across the ages."}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-4">
                    <button 
                      onClick={downloadImage}
                      className="flex-1 flex items-center justify-center gap-3 px-8 py-5 bg-white text-black rounded-full font-bold hover:scale-105 active:scale-95 transition-all"
                    >
                      <Download className="w-5 h-5" /> Save Memory
                    </button>
                    <button 
                      className="p-5 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-all hover:scale-110 active:scale-90"
                      title="Share rift coordinates"
                    >
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="pt-8 border-t border-white/10">
                    <button 
                      onClick={() => setState('CAPTURE')}
                      className="text-white/40 hover:text-white flex items-center gap-2 transition-colors uppercase tracking-widest text-xs font-bold"
                    >
                      <ArrowLeft className="w-4 h-4" /> Another Journey
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {error && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 max-w-md w-full animate-slide-up">
          <div className="bg-red-500/10 border border-red-500/20 backdrop-blur-xl p-4 rounded-2xl flex items-center justify-between gap-4">
            <p className="text-red-400 text-sm font-medium">{error}</p>
            <button onClick={() => setError(null)} className="p-1 hover:bg-white/10 rounded-full transition-colors">
              <X className="w-4 h-4 text-red-400" />
            </button>
          </div>
        </div>
      )}

      {/* Footer Decoration */}
      <footer className="relative z-10 py-12 text-center text-white/20 font-mono text-[10px] uppercase tracking-[0.4em]">
        Chronos System v4.0 // Unauthorized temporal distribution prohibited
      </footer>
    </div>
  );
}
