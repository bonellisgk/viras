/**
 * Utility for handling PCM audio capture and playback
 */

export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private onAudioData: (base64Data: string) => void;
  private onVolumeChange?: (volume: number) => void;

  constructor(onAudioData: (base64Data: string) => void, onVolumeChange?: (volume: number) => void) {
    this.onAudioData = onAudioData;
    this.onVolumeChange = onVolumeChange;
  }

  async start(context: AudioContext) {
    try {
      this.audioContext = context;
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000
        } 
      });
      console.log("Microphone stream acquired successfully");
      console.log("AudioContext Sample Rate:", this.audioContext.sampleRate);
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      
      // Use 2048 for lower latency
      this.processor = this.audioContext.createScriptProcessor(2048, 1, 1);
      
      this.processor.onaudioprocess = (e) => {
        if (this.audioContext?.state === 'suspended') {
          this.audioContext.resume();
        }

        const inputData = e.inputBuffer.getChannelData(0);
        
        // Calculate volume for UI
        if (this.onVolumeChange) {
          let sum = 0;
          for (let i = 0; i < inputData.length; i++) {
            sum += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sum / inputData.length);
          this.onVolumeChange(rms);
        }

        const pcmData = this.floatTo16BitPCM(inputData);
        const base64Data = this.arrayBufferToBase64(pcmData);
        this.onAudioData(base64Data);
      };

      this.source.connect(this.processor);
      
      // Use a GainNode with 0 volume to keep the processor alive without feedback
      const dummyGain = this.audioContext.createGain();
      dummyGain.gain.value = 0;
      this.processor.connect(dummyGain);
      dummyGain.connect(this.audioContext.destination);
      
      console.log("Audio capture active at 16kHz");
    } catch (error) {
      console.error("CRITICAL: Failed to start audio capture:", error);
      throw error;
    }
  }

  stop() {
    this.processor?.disconnect();
    this.source?.disconnect();
    this.stream?.getTracks().forEach(track => track.stop());
    
    this.processor = null;
    this.source = null;
    this.stream = null;
    console.log("Audio capture stopped");
  }

  private floatTo16BitPCM(input: Float32Array): ArrayBuffer {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return buffer;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
}

export class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private nextStartTime: number = 0;
  private activeSources: Set<AudioBufferSourceNode> = new Set();

  constructor(context: AudioContext) {
    this.audioContext = context;
    this.nextStartTime = 0;
  }

  async playChunk(base64Data: string) {
    if (!this.audioContext) {
      console.warn("AudioPlayer: No AudioContext available for playback");
      return;
    }
    
    try {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      const binary = atob(base64Data);
      const buffer = new ArrayBuffer(binary.length);
      const bytes = new Uint8Array(buffer);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      // Gemini sends 16-bit PCM, little-endian, 24kHz
      const pcmData = new Int16Array(buffer);
      const floatData = new Float32Array(pcmData.length);
      for (let i = 0; i < pcmData.length; i++) {
        floatData[i] = pcmData[i] / 32768.0;
      }

      const audioBuffer = this.audioContext.createBuffer(1, floatData.length, 24000);
      audioBuffer.getChannelData(0).set(floatData);

      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.audioContext.destination);

      const startTime = Math.max(this.audioContext.currentTime, this.nextStartTime);
      source.start(startTime);
      this.nextStartTime = startTime + audioBuffer.duration;
      
      this.activeSources.add(source);
      source.onended = () => {
        this.activeSources.delete(source);
      };
      
      // console.log("Audio chunk queued for playback at", startTime);
    } catch (error) {
      console.error("AudioPlayer: Error playing audio chunk:", error);
    }
  }

  stop() {
    this.activeSources.forEach(source => {
      try {
        source.stop();
      } catch (e) {
        // Ignore errors if source already stopped
      }
    });
    this.activeSources.clear();
    this.nextStartTime = 0;
  }
}
