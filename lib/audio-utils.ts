export function encodePCM16ToBase64(pcm16: Int16Array): string {
  const uint8 = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < uint8.length; i += chunkSize) {
    binary += String.fromCharCode.apply(
      null, 
      uint8.subarray(i, i + chunkSize) as unknown as number[]
    );
  }
  return btoa(binary);
}

export function decodeBase64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const float32 = new Float32Array(bytes.length / 2);
  for (let i = 0; i < float32.length; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768; // Little endian default true
  }
  return float32;
}

export const createPcmRecorderWorklet = () => {
  const code = `
      class PCMRecorderProcessor extends AudioWorkletProcessor {
          process(inputs, outputs, parameters) {
              const input = inputs[0];
              if (input && input.length > 0) {
                  const channelData = input[0];
                  if (channelData && channelData.length > 0) {
                      const pcm16 = new Int16Array(channelData.length);
                      for (let i = 0; i < channelData.length; i++) {
                          const s = Math.max(-1, Math.min(1, channelData[i]));
                          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                      }
                      this.port.postMessage(pcm16.buffer, [pcm16.buffer]);
                  }
              }
              return true;
          }
      }
      registerProcessor('pcm-recorder-processor', PCMRecorderProcessor);
  `;
  const blob = new Blob([code], { type: 'application/javascript' });
  return URL.createObjectURL(blob);
};
