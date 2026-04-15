import { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Type } from "@google/genai";
import { AudioStreamer, AudioPlayer } from '../lib/audio-utils';

const SYSTEM_INSTRUCTION = `You are Viras, a polite and professional personal AI call agent. 
Your goal is to assist the user by answering questions and scheduling meetings.
You MUST speak in a mix of Tamil and English (Tanglish) or pure Tamil, as it feels natural and friendly for users in Tamil Nadu.
Always be professional, patient, and helpful. 
When scheduling a meeting, ask for the date, time, and purpose.
Once you have the details, use the 'schedule_meeting' tool.
If the user is done talking, respond politely and professionally.
Example Tanglish: "Hello! Naan Viras. Ungaluku eppadi help panna mudiyum? Meeting schedule pannaணுமா?"
`;

export interface Meeting {
  id: string;
  title: string;
  date: string;
  time: string;
  description: string;
}

export function useLiveAPI() {
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcript, setTranscript] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  
  const sessionRef = useRef<any>(null);
  const streamerRef = useRef<AudioStreamer | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const playerContextRef = useRef<AudioContext | null>(null);
  const isMutedRef = useRef(false);
  const isSpeakerMutedRef = useRef(false);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isSpeakerMutedRef.current = isSpeakerMuted;
  }, [isSpeakerMuted]);

  const handleToolCall = useCallback(async (toolCall: any) => {
    if (toolCall.name === 'schedule_meeting') {
      const { title, date, time, description } = toolCall.args;
      const newMeeting: Meeting = {
        id: Math.random().toString(36).substr(2, 9),
        title,
        date,
        time,
        description
      };
      setMeetings(prev => [...prev, newMeeting]);
      
      // Send response back to Gemini
      if (sessionRef.current) {
        sessionRef.current.sendToolResponse({
          functionResponses: [{
            name: 'schedule_meeting',
            response: { success: true, meeting: newMeeting },
            id: toolCall.id
          }]
        });
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    sessionRef.current?.close();
    streamerRef.current?.stop();
    playerRef.current?.stop();
    
    audioContextRef.current?.close();
    playerContextRef.current?.close();
    audioContextRef.current = null;
    playerContextRef.current = null;

    setIsConnected(false);
    setIsListening(false);
    setIsSpeaking(false);
    setVolume(0);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      if (next) setVolume(0);
      return next;
    });
  }, []);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerMuted(prev => {
      const next = !prev;
      if (next) {
        playerRef.current?.stop();
        setIsSpeaking(false);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  const connect = useCallback(async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing. Please set it in the Secrets panel.");
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    
    // Expose sendText for debugging
    (window as any).sendVirasText = (text: string) => {
      if (sessionRef.current) {
        console.log("Sending manual text input:", text);
        sessionRef.current.sendRealtimeInput({ text });
      } else {
        console.warn("Session not ready for text input");
      }
    };
    
    // Clean up existing contexts if any before creating new ones
    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => {});
    }
    if (playerContextRef.current) {
      await playerContextRef.current.close().catch(() => {});
    }
    
    // Create AudioContext here (during user gesture)
    const audioContext = new AudioContext({ sampleRate: 16000 });
    const playerContext = new AudioContext({ sampleRate: 24000 });
    
    audioContextRef.current = audioContext;
    playerContextRef.current = playerContext;
    
    playerRef.current = new AudioPlayer(playerContext);

    // 1. Define a way to resolve the session later
    let resolveSession: (session: any) => void;
    const sessionPromise = new Promise<any>((resolve) => {
      resolveSession = resolve;
    });

    // 2. Initialize streamer FIRST with the promise
    let lastLogTime = 0;
    streamerRef.current = new AudioStreamer(
      (base64Data) => {
        if (isMutedRef.current) return;
        
        sessionPromise.then((session) => {
          const now = Date.now();
          if (now - lastLogTime > 5000) {
            console.log(">>> Sending audio data to Gemini...");
            lastLogTime = now;
          }
          session.sendRealtimeInput({
            audio: {
              data: base64Data,
              mimeType: 'audio/pcm;rate=16000'
            }
          });
        }).catch(() => {});
      },
      (vol) => {
        if (isMutedRef.current) {
          setVolume(0);
        } else {
          setVolume(vol);
        }
      }
    );

    console.log("Connecting to Gemini Live API...");
    const realSessionPromise = ai.live.connect({
      model: "gemini-3.1-flash-live-preview",
      callbacks: {
        onopen: () => {
          console.log("Live API Connection Opened successfully");
          setIsConnected(true);
          setIsListening(true);
          
          // Resolve our internal promise so streamer can start sending
          realSessionPromise.then(resolveSession);

          streamerRef.current?.start(audioContext).then(() => {
            console.log("Microphone streaming started");
          }).catch(err => {
            console.error("Failed to start microphone streamer:", err);
          });
        },
        onmessage: async (message: LiveServerMessage) => {
          // Heartbeat log
          // console.log("AI Message Received:", message);
          
          if ((message as any).setupComplete) {
            console.log("AI Setup Complete - Sending initial greeting prompt");
            sessionPromise.then((session) => {
              session.sendRealtimeInput({
                text: "Please introduce yourself as Viras, a polite personal AI call agent. Greet the user and ask how you can help today in a friendly Tanglish tone. Speak now."
              });
            });
          }

          const audioPart = message.serverContent?.modelTurn?.parts?.find(p => p.inlineData);
          if (audioPart?.inlineData?.data) {
            console.log("AI is sending audio data:", audioPart.inlineData.data.length, "bytes");
            if (!isSpeakerMutedRef.current) {
              playerRef.current?.playChunk(audioPart.inlineData.data);
              setIsSpeaking(true);
            }
          }

          if (message.serverContent?.modelTurn?.parts) {
            const textParts = message.serverContent.modelTurn.parts.filter(p => p.text);
            if (textParts.length > 0) {
              const text = textParts.map(p => p.text).join(' ');
              console.log("AI Transcript:", text);
              setTranscript(prev => [...prev, { role: 'model', text }]);
            }
          }

          const userTurn = (message as any).serverContent?.userTurn;
          if (userTurn?.parts) {
             const userText = userTurn.parts.filter((p: any) => p.text).map((p: any) => p.text).join(' ');
             if (userText) {
               console.log("User transcript detected:", userText);
               setTranscript(prev => [...prev, { role: 'user', text: userText }]);
             }
          }

          if (message.serverContent?.interrupted) {
            playerRef.current?.stop();
            setIsSpeaking(false);
          }

          const toolCalls = message.toolCall?.functionCalls;
          if (toolCalls) {
            for (const call of toolCalls) {
              await handleToolCall(call);
            }
          }

          if (message.serverContent?.turnComplete) {
            setIsSpeaking(false);
          }
        },
        onclose: () => {
          console.log("Live API Connection Closed");
          disconnect();
        },
        onerror: (err) => {
          console.error("Live API Socket Error:", err);
          disconnect();
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
        },
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{
          functionDeclarations: [{
            name: "schedule_meeting",
            description: "Schedule a meeting with the user.",
            parameters: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "The title of the meeting" },
                date: { type: Type.STRING, description: "The date of the meeting (e.g. 2024-05-20)" },
                time: { type: Type.STRING, description: "The time of the meeting (e.g. 10:00 AM)" },
                description: { type: Type.STRING, description: "A brief description of the meeting" }
              },
              required: ["title", "date", "time"]
            }
          }]
        }],
        inputAudioTranscription: {},
        outputAudioTranscription: {}
      },
    });

    try {
      sessionRef.current = await realSessionPromise;
    } catch (err) {
      console.error("Failed to establish session:", err);
      setIsConnected(false);
    }
  }, [handleToolCall, disconnect]);

  return {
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
    toggleSpeaker,
    sendText: (text: string) => (window as any).sendVirasText?.(text)
  };
}
