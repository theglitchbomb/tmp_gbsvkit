/**
 * AudioManager using Web Audio API for optimal performance and control
 *
 * Features:
 * - Web Audio API for sound effects (better performance, multiple simultaneous plays)
 * - HTML5 Audio for background music (better for streaming long audio)
 * - HTML5 Audio for looping sound effects (like alarm loop)
 * - Audio buffer caching for instant playback
 * - Proper volume control and mixing
 * - AudioContext initializes immediately on app load
 * - Background music playback requires user interaction (autoplay policy compliance)
 * - Auto-pause background music when tab is hidden
 */

interface SoundEffectConfig {
	buffer: AudioBuffer | null;
	volume: number;
}

interface LoopingSound {
	audio: HTMLAudioElement;
	volume: number;
}

class AudioManager {
	private audioContext: AudioContext | null = null;
	private backgroundMusic: HTMLAudioElement | null = null;
	private soundEffects: Map<string, SoundEffectConfig> = new Map();
	private loopingSounds: Map<string, LoopingSound> = new Map();
	private hasUserInteracted = false;
	private pendingPlay = false;
	private wasPlayingBeforeHidden = false;

	// Master volume controls
	private masterVolume = 1.0;
	private musicVolume = 0.6;
	private sfxVolume = 0.8;

	// Gain nodes for mixing
	private masterGainNode: GainNode | null = null;

	/**
	 * Initialize the AudioContext (can be called immediately on app load)
	 */
	initializeAudioContext(): void {
		if (this.audioContext) return;

		// Create AudioContext (works across browsers)
		this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

		// Create master gain node for overall volume control
		this.masterGainNode = this.audioContext.createGain();
		this.masterGainNode.gain.value = this.masterVolume;
		this.masterGainNode.connect(this.audioContext.destination);

		console.log('Web Audio API initialized');

		// Decode any queued sound effects that were loaded before AudioContext existed
		this.decodeQueuedSoundEffects();
	}

	/**
	 * Decode any sound effects that were preloaded before AudioContext was initialized
	 */
	private async decodeQueuedSoundEffects(): Promise<void> {
		if (!this.audioContext) return;

		const decodePromises: Promise<void>[] = [];

		this.soundEffects.forEach((config, name) => {
			if (!config.buffer && (config as any).arrayBuffer) {
				const promise = this.audioContext!.decodeAudioData((config as any).arrayBuffer)
					.then((audioBuffer) => {
						config.buffer = audioBuffer;
						delete (config as any).arrayBuffer;
						console.log(`Decoded queued sound effect: ${name}`);
					})
					.catch((error) => {
						console.warn(`Failed to decode queued sound effect ${name}:`, error);
					});
				decodePromises.push(promise);
			}
		});

		await Promise.all(decodePromises);
	}

	/**
	 * Initialize background music (uses HTML5 Audio for streaming)
	 */
	async initializeBackgroundMusic(src: string): Promise<void> {
		if (this.backgroundMusic) {
			this.backgroundMusic.pause();
			this.backgroundMusic = null;
		}

		this.backgroundMusic = new Audio(src);
		this.backgroundMusic.loop = true;
		this.backgroundMusic.volume = this.musicVolume * this.masterVolume;
		this.backgroundMusic.preload = 'auto';

		try {
			await this.backgroundMusic.load();
		} catch (error) {
			console.warn('Failed to load background music:', error);
		}
	}

	/**
	 * Play background music (requires user interaction due to browser autoplay policies)
	 */
	async playBackgroundMusic(): Promise<void> {
		if (!this.backgroundMusic) return;

		if (!this.hasUserInteracted) {
			this.pendingPlay = true;
			return;
		}

		try {
			await this.backgroundMusic.play();
			this.pendingPlay = false;
		} catch (error) {
			console.warn('Failed to play background music:', error);
		}
	}

	/**
	 * Enable audio playback on first user interaction (required by browser autoplay policies)
	 */
	enableAudioOnUserInteraction(): void {
		if (this.hasUserInteracted) return;

		this.hasUserInteracted = true;

		// Initialize AudioContext if not already done (fallback)
		if (!this.audioContext) {
			this.initializeAudioContext();
		}

		// Resume AudioContext if suspended (required by some browsers)
		if (this.audioContext?.state === 'suspended') {
			this.audioContext.resume();
		}

		// Play pending background music
		if (this.pendingPlay && this.backgroundMusic) {
			this.playBackgroundMusic();
		}
	}

	/**
	 * Stop background music
	 */
	stopBackgroundMusic(): void {
		if (this.backgroundMusic) {
			this.backgroundMusic.pause();
			this.backgroundMusic.currentTime = 0;
		}
	}

	/**
	 * Pause background music (can be resumed)
	 */
	pauseBackgroundMusic(): void {
		if (this.backgroundMusic) {
			this.backgroundMusic.pause();
		}
	}

	/**
	 * Resume background music
	 */
	resumeBackgroundMusic(): void {
		if (this.backgroundMusic && this.hasUserInteracted) {
			this.backgroundMusic.play().catch((error) => {
				console.warn('Failed to resume background music:', error);
			});
		}
	}

	/**
	 * Check if background music is currently playing
	 */
	isBackgroundMusicPlaying(): boolean {
		if (!this.backgroundMusic) return false;
		return !this.backgroundMusic.paused;
	}

	/**
	 * Handle page visibility change (auto-pause when tab is hidden)
	 */
	handleVisibilityChange(isVisible: boolean): void {
		if (!isVisible) {
			// Page is hidden - pause background music if playing
			if (this.isBackgroundMusicPlaying()) {
				this.wasPlayingBeforeHidden = true;
				this.pauseBackgroundMusic();
				console.log('Background music paused (tab hidden)');
			} else {
				this.wasPlayingBeforeHidden = false;
			}
		} else {
			// Page is visible - resume if it was playing before
			if (this.wasPlayingBeforeHidden && this.hasUserInteracted) {
				this.resumeBackgroundMusic();
				this.wasPlayingBeforeHidden = false;
				console.log('Background music resumed (tab visible)');
			}
		}
	}

	/**
	 * Set background music volume (0.0 - 1.0)
	 */
	setBackgroundVolume(volume: number): void {
		this.musicVolume = Math.max(0, Math.min(1, volume));
		if (this.backgroundMusic) {
			this.backgroundMusic.volume = this.musicVolume * this.masterVolume;
		}
	}

	/**
	 * Set sound effects volume (0.0 - 1.0)
	 */
	setSFXVolume(volume: number): void {
		this.sfxVolume = Math.max(0, Math.min(1, volume));

		// Update all active looping sounds
		this.loopingSounds.forEach((sound) => {
			sound.audio.volume = sound.volume * this.sfxVolume * this.masterVolume;
		});
	}

	/**
	 * Set master volume (0.0 - 1.0)
	 */
	setMasterVolume(volume: number): void {
		this.masterVolume = Math.max(0, Math.min(1, volume));

		// Update background music volume
		if (this.backgroundMusic) {
			this.backgroundMusic.volume = this.musicVolume * this.masterVolume;
		}

		// Update master gain node
		if (this.masterGainNode) {
			this.masterGainNode.gain.value = this.masterVolume;
		}

		// Update all active looping sounds
		this.loopingSounds.forEach((sound) => {
			sound.audio.volume = sound.volume * this.sfxVolume * this.masterVolume;
		});
	}

	/**
	 * Preload a sound effect using Web Audio API
	 */
	async preloadSoundEffect(name: string, src: string, defaultVolume: number = 0.5): Promise<void> {
		try {
			const response = await fetch(src);
			const arrayBuffer = await response.arrayBuffer();

			// Store temporarily - will decode when AudioContext is ready
			this.soundEffects.set(name, {
				buffer: null,
				volume: defaultVolume
			});

			// Decode immediately if AudioContext exists
			if (this.audioContext) {
				const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
				const config = this.soundEffects.get(name);
				if (config) {
					config.buffer = audioBuffer;
				}
				console.log(`Preloaded sound effect: ${name}`);
			} else {
				// Store raw data to decode later when context is initialized
				(this.soundEffects.get(name) as any).arrayBuffer = arrayBuffer;
				console.log(`Queued sound effect for decoding: ${name}`);
			}
		} catch (error) {
			console.warn(`Failed to preload sound effect ${name}:`, error);
		}
	}

	/**
	 * Preload a looping sound using HTML5 Audio
	 */
	async preloadLoopingSound(name: string, src: string, defaultVolume: number = 0.5): Promise<void> {
		try {
			const audio = new Audio(src);
			audio.loop = true;
			audio.volume = defaultVolume * this.sfxVolume * this.masterVolume;
			audio.preload = 'auto';

			await audio.load();

			this.loopingSounds.set(name, {
				audio,
				volume: defaultVolume
			});

			console.log(`Preloaded looping sound: ${name}`);
		} catch (error) {
			console.warn(`Failed to preload looping sound ${name}:`, error);
		}
	}

	/**
	 * Play a looping sound
	 */
	async playLoopingSound(name: string): Promise<void> {
		const loopingSound = this.loopingSounds.get(name);
		if (!loopingSound) {
			console.warn(`Looping sound not found: ${name}`);
			return;
		}

		if (!this.hasUserInteracted) {
			console.warn('Cannot play looping sound - user interaction required');
			return;
		}

		try {
			await loopingSound.audio.play();
		} catch (error) {
			console.warn(`Failed to play looping sound ${name}:`, error);
		}
	}

	/**
	 * Stop a looping sound
	 */
	stopLoopingSound(name: string): void {
		const loopingSound = this.loopingSounds.get(name);
		if (!loopingSound) {
			console.warn(`Looping sound not found: ${name}`);
			return;
		}

		loopingSound.audio.pause();
		loopingSound.audio.currentTime = 0;
	}

	/**
	 * Check if a looping sound is currently playing
	 */
	isLoopingSoundPlaying(name: string): boolean {
		const loopingSound = this.loopingSounds.get(name);
		if (!loopingSound) return false;
		return !loopingSound.audio.paused;
	}

	/**
	 * Play a sound effect using Web Audio API
	 * Creates a new source each time for concurrent playback
	 */
	async playSoundEffect(name: string, volumeOverride?: number): Promise<void> {
		if (!this.audioContext || !this.masterGainNode) {
			console.warn('AudioContext not initialized');
			return;
		}

		const config = this.soundEffects.get(name);
		if (!config) {
			console.warn(`Sound effect not found: ${name}`);
			return;
		}

		// Decode buffer if not yet decoded (lazy decoding - should rarely happen now)
		if (!config.buffer && (config as any).arrayBuffer) {
			try {
				config.buffer = await this.audioContext.decodeAudioData((config as any).arrayBuffer);
				delete (config as any).arrayBuffer;
			} catch (error) {
				console.warn(`Failed to decode audio buffer for ${name}:`, error);
				return;
			}
		}

		if (!config.buffer) {
			console.warn(`Audio buffer not ready for ${name}`);
			return;
		}

		try {
			// Resume AudioContext if suspended (some browsers suspend until user interaction)
			if (this.audioContext.state === 'suspended') {
				await this.audioContext.resume();
			}

			// Create a new buffer source for this playback
			const source = this.audioContext.createBufferSource();
			source.buffer = config.buffer;

			// Create gain node for individual sound volume control
			const gainNode = this.audioContext.createGain();
			const volume = volumeOverride ?? config.volume;
			gainNode.gain.value = volume * this.sfxVolume;

			// Connect: source -> gain -> master -> destination
			source.connect(gainNode);
			gainNode.connect(this.masterGainNode);

			// Play the sound
			source.start(0);

			// Cleanup: source nodes are one-time use
			source.onended = () => {
				source.disconnect();
				gainNode.disconnect();
			};
		} catch (error) {
			console.warn(`Failed to play sound effect ${name}:`, error);
		}
	}

	/**
	 * Play a sound effect with pitch variation for variety
	 */
	async playSoundEffectWithPitch(
		name: string,
		pitchVariation: number = 0.1,
		volumeOverride?: number
	): Promise<void> {
		if (!this.audioContext || !this.masterGainNode) {
			console.warn('AudioContext not initialized');
			return;
		}

		const config = this.soundEffects.get(name);
		if (!config || !config.buffer) {
			console.warn(`Sound effect not ready: ${name}`);
			return;
		}

		try {
			// Resume AudioContext if suspended
			if (this.audioContext.state === 'suspended') {
				await this.audioContext.resume();
			}

			const source = this.audioContext.createBufferSource();
			source.buffer = config.buffer;

			// Random pitch variation (0.9 - 1.1 with default variation)
			source.playbackRate.value = 1 + (Math.random() - 0.5) * pitchVariation * 2;

			const gainNode = this.audioContext.createGain();
			const volume = volumeOverride ?? config.volume;
			gainNode.gain.value = volume * this.sfxVolume;

			source.connect(gainNode);
			gainNode.connect(this.masterGainNode);
			source.start(0);

			source.onended = () => {
				source.disconnect();
				gainNode.disconnect();
			};
		} catch (error) {
			console.warn(`Failed to play sound effect with pitch ${name}:`, error);
		}
	}

	/**
	 * Cleanup all audio resources
	 */
	cleanup(): void {
		this.stopBackgroundMusic();

		// Stop all looping sounds
		this.loopingSounds.forEach((sound, name) => {
			this.stopLoopingSound(name);
		});

		if (this.audioContext) {
			this.audioContext.close();
			this.audioContext = null;
		}

		this.masterGainNode = null;
		this.soundEffects.clear();
		this.loopingSounds.clear();
		this.hasUserInteracted = false;
		this.pendingPlay = false;
		this.wasPlayingBeforeHidden = false;
	}

	/**
	 * Get current AudioContext state (for debugging)
	 */
	getAudioContextState(): string {
		return this.audioContext?.state ?? 'not initialized';
	}

	/**
	 * Check if audio is ready to play
	 */
	isReady(): boolean {
		return this.audioContext !== null;
	}
}

export const audioManager = new AudioManager();
