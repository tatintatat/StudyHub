<script lang="ts">
	let {
		size = 30,
		href = '/dashboard',
		light = false
	}: { size?: number; href?: string; light?: boolean } = $props();
</script>

<a {href} class="group flex min-h-11 items-center gap-3 no-underline" aria-label="StudyHub home">
	<!-- A sheet of paper with a folded corner and a circuit node. -->
	<svg
		viewBox="0 0 40 40"
		width={size}
		height={size}
		class="shrink-0 transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-105"
		aria-hidden="true"
	>
		<defs>
			<linearGradient id="sh-logo-g" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="#7be8ff" />
				<stop offset="1" stop-color="#4da3ff" />
			</linearGradient>
		</defs>
		<path d="M7 4h18l9 9v23a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="url(#sh-logo-g)" stroke="#08183a" stroke-width="2.4" stroke-linejoin="round" />
		<path d="M25 4v7a2 2 0 0 0 2 2h7" fill="#eaf6ff" stroke="#08183a" stroke-width="2.4" stroke-linejoin="round" />
		<path d="M11 21h6l3 4h6M11 29h5" fill="none" stroke="#08183a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
		<circle cx="27" cy="25" r="2.6" fill="#08183a" />
	</svg>
	<span
		class="hidden font-display text-[1.5rem] font-bold leading-none tracking-[-0.03em] min-[380px]:inline"
		class:text-white={light}
	>
		Study<span class="bg-gradient-to-r from-royal to-[#19b8e6] bg-clip-text text-transparent" class:!text-volt={light} class:!bg-none={light}>Hub</span>
	</span>
</a>
