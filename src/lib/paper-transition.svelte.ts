// Shared flag for the "after sign-in" paper animation.
// The login form marks it; the root layout starts it right before the next page renders.
export const paper = $state({ enter: 0 });

const KEY = 'sh-enter';

export function markEnter() {
	try {
		sessionStorage.setItem(KEY, '1');
	} catch {
		/* storage can be blocked; the animation is optional */
	}
}

export function consumeEnter(): boolean {
	try {
		if (sessionStorage.getItem(KEY)) {
			sessionStorage.removeItem(KEY);
			return true;
		}
	} catch {
		/* ignore */
	}
	return false;
}
