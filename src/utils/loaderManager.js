class LoaderManager {
  constructor() {
    this.sequences = {
      1: { count: 240, path: '/sequences/sequence-1/frame_', loaded: false, images: [], progress: 0, loading: false },
      2: { count: 300, path: '/sequences/sequence-2/frame_', loaded: false, images: [], progress: 0, loading: false },
      3: { count: 300, path: '/sequences/sequence-3/frame_', loaded: false, images: [], progress: 0, loading: false }
    };
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    // Initial emission
    listener({ ...this.sequences });
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(listener => listener({ ...this.sequences }));
  }

  getImages(seqId) {
    return this.sequences[seqId]?.images || [];
  }

  isSequenceLoaded(seqId) {
    return this.sequences[seqId]?.loaded || false;
  }

  async loadSequence(seqId) {
    const seq = this.sequences[seqId];
    if (!seq || seq.loaded || seq.loading) return;

    seq.loading = true;
    this.notify();

    let loadedCount = 0;
    const promises = [];

    for (let i = 1; i <= seq.count; i++) {
      const indexStr = String(i).padStart(3, '0');
      const src = `${seq.path}${indexStr}.jpg`;

      const promise = new Promise((resolve) => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
          loadedCount++;
          seq.progress = Math.round((loadedCount / seq.count) * 100);
          this.notify();
          resolve();
        };
        img.onerror = () => {
          loadedCount++;
          seq.progress = Math.round((loadedCount / seq.count) * 100);
          this.notify();
          resolve(); // Resolve anyway so loading doesn't freeze
        };
        seq.images[i - 1] = img; // Keep order
      });

      promises.push(promise);
    }

    await Promise.all(promises);
    seq.loaded = true;
    seq.loading = false;
    this.notify();

    // Preload next sequence automatically
    if (seqId === 1) {
      // Small delay before starting next load to ensure main threads are clear
      setTimeout(() => this.loadSequence(2), 500);
    } else if (seqId === 2) {
      setTimeout(() => this.loadSequence(3), 500);
    }
  }
}

export const loaderManager = new LoaderManager();
export default loaderManager;
