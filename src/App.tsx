import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, PhoneOff, Mic, MicOff, Calendar, MessageSquare, User, Bot, Clock, X, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useLiveAPI, Meeting } from './hooks/use-live-api';
import { cn } from '@/lib/utils';

export default function App() {
  const { 
    isConnected, 
    isListening, 
    isSpeaking, 
    volume,
    transcript, 
    meetings, 
    connect, 
    disconnect,
    isMuted,
    toggleMute,
    isSpeakerMuted,
    toggleSpeaker
  } = useLiveAPI();

  const [showMeetings, setShowMeetings] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [debugText, setDebugText] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (volume > 0.01) {
      setMicActive(true);
    } else {
      const timer = setTimeout(() => setMicActive(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [volume]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const handleCallToggle = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect();
    }
  };

  const sendTestText = () => {
    if (isConnected) {
      // Access the internal session if possible, or add a method to useLiveAPI
      console.log("Sending test text: 'Hello, can you hear me?'");
      // For now, let's just log. I'll add a 'sendText' method to useLiveAPI.
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0502] text-white font-sans selection:bg-orange-500/30 relative">
      {/* Atmospheric Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-900/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-orange-600/10 rounded-full blur-[150px]" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-blue-900/10 rounded-full blur-[100px]" />
      </div>

      <TooltipProvider>
        <div className="relative z-10 max-w-5xl mx-auto px-6 py-12 min-h-screen flex flex-col">
          {/* Header */}
          <header className="flex justify-between items-center mb-12">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-600/20">
                <Bot className="text-white w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Viras AI</h1>
                <p className="text-xs text-orange-200/50 uppercase tracking-widest font-semibold">Personal Call Agent</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-green-500 animate-pulse" : "bg-red-500")} />
                <span className="text-[10px] uppercase tracking-widest font-bold opacity-70">
                  {isConnected ? "Connected" : "Offline"}
                </span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowMeetings(!showMeetings)}
                className="relative hover:bg-white/5"
              >
                <Calendar className="w-5 h-5" />
                {meetings.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange-600 text-[10px] flex items-center justify-center rounded-full font-bold">
                    {meetings.length}
                  </span>
                )}
              </Button>
            </div>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center relative">
            <AnimatePresence mode="wait">
              {!isConnected ? (
                <motion.div 
                  key="landing"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="text-center max-w-md"
                >
                  <div className="mb-8 relative inline-block">
                    <div className="absolute inset-0 bg-orange-600/20 blur-3xl rounded-full" />
                    <Avatar className="w-32 h-32 border-4 border-white/10 relative z-10 shadow-2xl">
                      <AvatarImage src="https://picsum.photos/seed/anbu/200" />
                      <AvatarFallback className="bg-orange-900 text-3xl">A</AvatarFallback>
                    </Avatar>
                  </div>
                  <h2 className="text-4xl font-bold mb-4 tracking-tight">Ready to assist you</h2>
                  <p className="text-gray-400 mb-10 leading-relaxed">
                    I can answer your questions and schedule meetings in Tamil and Tanglish. 
                    Just tap the button to start talking.
                  </p>
                  <Button 
                    size="lg" 
                    onClick={handleCallToggle}
                    className="bg-orange-600 hover:bg-orange-500 text-white px-10 py-7 rounded-2xl text-lg font-bold shadow-xl shadow-orange-600/20 transition-all hover:scale-105 active:scale-95"
                  >
                    <Phone className="mr-3 w-6 h-6 fill-current" />
                    Call Viras
                  </Button>
                </motion.div>
              ) : (
                <motion.div 
                  key="active-call"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  className="w-full h-full flex flex-col items-center"
                >
                  {/* Call Visualizer */}
                  <div className="flex-1 flex flex-col items-center justify-center w-full relative">
                    <div className="relative mb-12">
                      {/* Pulsing Rings */}
                      <AnimatePresence>
                        {(isListening || isSpeaking) && (
                          <>
                            <motion.div 
                              initial={{ scale: 1, opacity: 0.5 }}
                              animate={{ scale: 1.8, opacity: 0 }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                              className="absolute inset-0 bg-orange-600 rounded-full"
                            />
                            <motion.div 
                              initial={{ scale: 1, opacity: 0.3 }}
                              animate={{ scale: 2.5, opacity: 0 }}
                              transition={{ duration: 2.5, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                              className="absolute inset-0 bg-orange-600 rounded-full"
                            />
                          </>
                        )}
                      </AnimatePresence>
                      
                      {/* Volume Meter Left */}
                      <div className="absolute -left-12 top-1/2 -translate-y-1/2 flex flex-col gap-1 h-32 justify-center items-end">
                        {[...Array(8)].map((_, i) => (
                          <motion.div
                            key={i}
                            animate={{ 
                              scaleX: volume * (10 + i * 5) > i ? 1 + (volume * 5) : 1,
                              backgroundColor: volume * (10 + i * 5) > i ? '#ea580c' : '#ffffff20'
                            }}
                            className="h-1.5 w-8 rounded-full bg-white/10 origin-right"
                          />
                        ))}
                      </div>

                      <Avatar className="w-48 h-48 border-4 border-orange-600/50 relative z-10 shadow-2xl">
                        <AvatarImage src="https://picsum.photos/seed/anbu/200" />
                        <AvatarFallback className="bg-orange-900 text-5xl">A</AvatarFallback>
                      </Avatar>

                      {/* Volume Meter */}
                      <div className="absolute -right-12 top-1/2 -translate-y-1/2 flex flex-col gap-1 h-32 justify-center">
                        {[...Array(8)].map((_, i) => (
                          <motion.div
                            key={i}
                            animate={{ 
                              scaleX: volume * (10 + i * 5) > i ? 1 + (volume * 5) : 1,
                              backgroundColor: volume * (10 + i * 5) > i ? '#ea580c' : '#ffffff20'
                            }}
                            className="h-1.5 w-8 rounded-full bg-white/10"
                          />
                        ))}
                      </div>

                      {/* Status Indicator */}
                      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
                        <Badge className={cn(
                          "px-4 py-1 text-xs font-bold uppercase tracking-widest border-none shadow-lg",
                          isMuted ? "bg-red-600 text-white" : (isSpeakerMuted ? "bg-yellow-600 text-white" : (isSpeaking ? "bg-blue-600 text-white" : "bg-orange-600 text-white"))
                        )}>
                          {isMuted ? "Muted" : (isSpeakerMuted ? "Speaker Off" : (isSpeaking ? "Viras is Speaking..." : "Listening..."))}
                        </Badge>
                        {micActive && !isSpeaking && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-[10px] text-orange-400 font-bold uppercase tracking-tighter"
                          >
                            Voice Detected
                          </motion.div>
                        )}
                      </div>
                    </div>

                    {/* Transcript Overlay */}
                    <div className="w-full max-w-2xl h-48 overflow-y-auto px-4 mb-8 mask-fade-edges scrollbar-hide">
                      <div className="space-y-4">
                        {transcript.map((item, i) => (
                          <motion.div 
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn(
                              "flex gap-3 max-w-[85%]",
                              item.role === 'user' ? "ml-auto flex-row-reverse" : ""
                            )}
                          >
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                              item.role === 'user' ? "bg-white/10" : "bg-orange-600/20"
                            )}>
                              {item.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-orange-500" />}
                            </div>
                            <div className={cn(
                              "px-4 py-2 rounded-2xl text-sm leading-relaxed",
                              item.role === 'user' ? "bg-white/5 text-gray-200" : "bg-orange-600/10 text-orange-100 border border-orange-600/20"
                            )}>
                              {item.text}
                            </div>
                          </motion.div>
                        ))}
                        <div ref={transcriptEndRef} />
                      </div>
                    </div>
                  </div>

                  {/* Call Controls */}
                  <div className="pb-12 flex items-center gap-8">
                    <div className="absolute -bottom-32 w-full max-w-xs flex gap-2 opacity-30 hover:opacity-100 transition-opacity">
                      <input 
                        type="text" 
                        value={debugText}
                        onChange={(e) => setDebugText(e.target.value)}
                        placeholder="Type to test AI..."
                        className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-xs outline-none focus:border-orange-500/50"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && debugText) {
                            (window as any).sendVirasText?.(debugText);
                            setDebugText("");
                          }
                        }}
                      />
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => {
                          if (debugText) {
                            (window as any).sendVirasText?.(debugText);
                            setDebugText("");
                          }
                        }}
                        className="h-8 text-[10px]"
                      >
                        Send
                      </Button>
                    </div>

                    <Tooltip>
                      <TooltipTrigger 
                        render={
                          <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={toggleMute}
                            className={cn(
                              "w-16 h-16 rounded-full border-white/10 transition-all",
                              isMuted ? "bg-red-600/20 border-red-600/50 hover:bg-red-600/30" : "bg-white/5 hover:bg-white/10"
                            )}
                          />
                        }
                      >
                        {isMuted ? <MicOff className="w-6 h-6 text-red-500" /> : <Mic className="w-6 h-6" />}
                      </TooltipTrigger>
                      <TooltipContent>{isMuted ? "Unmute" : "Mute"}</TooltipContent>
                    </Tooltip>

                    <Button 
                      onClick={handleCallToggle}
                      className="w-20 h-20 rounded-full bg-red-600 hover:bg-red-500 text-white shadow-xl shadow-red-600/20 transition-all hover:scale-110 active:scale-90"
                    >
                      <PhoneOff className="w-8 h-8 fill-current" />
                    </Button>

                    <Tooltip>
                      <TooltipTrigger 
                        render={
                          <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={toggleSpeaker}
                            className={cn(
                              "w-16 h-16 rounded-full border-white/10 transition-all",
                              isSpeakerMuted ? "bg-red-600/20 border-red-600/50 hover:bg-red-600/30" : "bg-white/5 hover:bg-white/10"
                            )}
                          />
                        }
                      >
                        {isSpeakerMuted ? <VolumeX className="w-6 h-6 text-red-500" /> : <Volume2 className="w-6 h-6" />}
                      </TooltipTrigger>
                      <TooltipContent>{isSpeakerMuted ? "Unmute Speaker" : "Mute Speaker"}</TooltipContent>
                    </Tooltip>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Meetings Sidebar/Overlay */}
          <AnimatePresence>
            {showMeetings && (
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute top-0 right-0 w-full sm:w-96 h-full bg-[#151619] border-l border-white/10 z-50 shadow-2xl flex flex-col"
              >
                <div className="p-6 flex justify-between items-center border-bottom border-white/5">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-orange-500" />
                    Scheduled Meetings
                  </h3>
                  <Button variant="ghost" size="icon" onClick={() => setShowMeetings(false)}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {meetings.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                      <Clock className="w-12 h-12 mb-4" />
                      <p>No meetings scheduled yet.</p>
                      <p className="text-sm">Ask Viras to schedule one!</p>
                    </div>
                  ) : (
                    meetings.map((meeting) => (
                      <Card key={meeting.id} className="bg-white/5 border-white/10 text-white overflow-hidden">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">{meeting.title}</CardTitle>
                          <div className="flex items-center gap-2 text-xs text-orange-400 font-medium">
                            <Clock className="w-3 h-3" />
                            {meeting.date} at {meeting.time}
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-gray-400 leading-relaxed">
                            {meeting.description}
                          </p>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </TooltipProvider>

      <style>{`
        .mask-fade-edges {
          mask-image: linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%);
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
