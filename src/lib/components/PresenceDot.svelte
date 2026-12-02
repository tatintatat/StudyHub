<script lang="ts">
	import { realtime } from '$lib/stores/realtime.svelte';

	let { userId, ring = 'white' }: { userId: string | null | undefined; ring?: string } = $props();
	const online = $derived(realtime.isOnline(userId));
</script>

<span
	class="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 transition-colors duration-300"
	style="border-color:{ring};background:{online ? '#1c9a5f' : '#B7C8E6'}"
	role="img"
	aria-label={online ? 'Online' : 'Offline'}
></span>
