import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '$lib/supabase/client';
import type { Message } from '$lib/types';

export interface IncomingToast {
	id: number;
	senderId: string;
	senderName: string;
	senderColor: string;
	preview: string;
}

type MessageListener = (message: Message) => void;

/**
 * One app-wide realtime hub, started once in the (app) layout.
 *  - Presence: a single channel is the only source of online/offline truth, so
 *    Messages, Community and the navbar can never disagree.
 *  - Messages: Postgres Changes pushes new rows to the receiver on any page.
 */
class RealtimeStore {
	/** user ids currently connected (any tab, any page) */
	online = $state<Set<string>>(new Set());
	unread = $state(0);
	toasts = $state<IncomingToast[]>([]);
	connected = $state(false);
	soundEnabled = $state(true);
	/** conversation partner currently on screen — no toast/sound for them */
	activePartner = $state<string | null>(null);

	#me: string | null = null;
	#channels: RealtimeChannel[] = [];
	#listeners = new Set<MessageListener>();
	#names = new Map<string, { name: string; color: string }>();
	#nextToast = 1;
	#audio: AudioContext | null = null;

	isOnline(userId: string | null | undefined): boolean {
		return !!userId && this.online.has(userId);
	}

	/** Subscribe to every message this user receives. Returns an unsubscribe fn. */
	onMessage(fn: MessageListener): () => void {
		this.#listeners.add(fn);
		return () => this.#listeners.delete(fn);
	}

	start(userId: string, initialUnread: number) {
		if (typeof window === 'undefined') return;
		if (this.#me === userId) return;
		this.stop();
		this.#me = userId;
		this.unread = initialUnread;
		try {
			this.soundEnabled = localStorage.getItem('pinboard_msg_sound') !== 'off';
		} catch {
			/* storage blocked */
		}

		const supabase = getSupabaseBrowserClient();

		const presence = supabase.channel('studyhub:presence', { config: { presence: { key: userId } } });
		presence
			.on('presence', { event: 'sync' }, () => {
				this.online = new Set(Object.keys(presence.presenceState()));
			})
			.subscribe(async (status) => {
				this.connected = status === 'SUBSCRIBED';
				if (status === 'SUBSCRIBED') await presence.track({ at: new Date().toISOString() });
			});

		const inbox = supabase
			.channel(`studyhub:inbox:${userId}`)
			.on(
				'postgres_changes',
				{ event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` },
				(payload) => void this.#handleIncoming(payload.new as Message)
			)
			.on(
				'postgres_changes',
				{ event: 'UPDATE', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` },
				() => void this.refreshUnread()
			)
			.subscribe();

		this.#channels = [presence, inbox];

		// Re-sync after the tab wakes up so nothing is missed while it slept.
		document.addEventListener('visibilitychange', this.#onVisible);
	}

	stop() {
		if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.#onVisible);
		const supabase = typeof window !== 'undefined' ? getSupabaseBrowserClient() : null;
		for (const channel of this.#channels) void supabase?.removeChannel(channel);
		this.#channels = [];
		this.#me = null;
		this.online = new Set();
		this.connected = false;
	}

	#onVisible = () => {
		if (document.visibilityState === 'visible') void this.refreshUnread();
	};

	async refreshUnread() {
		if (!this.#me) return;
		const { count } = await getSupabaseBrowserClient()
			.from('messages')
			.select('id', { count: 'exact', head: true })
			.eq('receiver_id', this.#me)
			.is('read_at', null);
		if (typeof count === 'number') this.unread = count;
	}

	async #senderInfo(id: string) {
		const cached = this.#names.get(id);
		if (cached) return cached;
		const { data } = await getSupabaseBrowserClient()
			.from('profiles')
			.select('full_name, avatar_color')
			.eq('id', id)
			.maybeSingle();
		const info = { name: data?.full_name ?? 'New message', color: data?.avatar_color ?? '#BFE0FF' };
		this.#names.set(id, info);
		return info;
	}

	async #handleIncoming(message: Message) {
		for (const fn of this.#listeners) fn(message);

		const viewing = this.activePartner === message.sender_id && document.visibilityState === 'visible';
		if (viewing) return; // the open thread marks it read itself

		this.unread += 1;
		const info = await this.#senderInfo(message.sender_id);
		const id = this.#nextToast++;
		this.toasts = [
			...this.toasts.slice(-2),
			{
				id,
				senderId: message.sender_id,
				senderName: info.name,
				senderColor: info.color,
				preview: message.body.length > 90 ? `${message.body.slice(0, 90)}…` : message.body
			}
		];
		setTimeout(() => this.dismissToast(id), 7000);
		this.#beep();
	}

	dismissToast(id: number) {
		this.toasts = this.toasts.filter((t) => t.id !== id);
	}

	setSound(on: boolean) {
		this.soundEnabled = on;
		try {
			localStorage.setItem('pinboard_msg_sound', on ? 'on' : 'off');
		} catch {
			/* ignore */
		}
	}

	#beep() {
		if (!this.soundEnabled) return;
		try {
			this.#audio ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
			const ctx = this.#audio;
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = 'sine';
			osc.frequency.setValueAtTime(880, ctx.currentTime);
			osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.14);
			gain.gain.setValueAtTime(0.07, ctx.currentTime);
			gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
			osc.connect(gain).connect(ctx.destination);
			osc.start();
			osc.stop(ctx.currentTime + 0.3);
		} catch {
			/* autoplay blocked — the toast and badge still show */
		}
	}
}

export const realtime = new RealtimeStore();
