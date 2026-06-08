import type { ReactNode } from "react";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { useFormContext } from "#/hooks/form";

interface SubscribeButtonProps {
	children: ReactNode;
	className?: string;
}

export function SubscribeButton({ children, className }: SubscribeButtonProps) {
	const form = useFormContext();

	return (
		<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
			{([canSubmit, isSubmitting]) => (
				<Button
					type="submit"
					disabled={!canSubmit || isSubmitting}
					className={className}
				>
					{isSubmitting ? <Spinner className="size-4" /> : children}
				</Button>
			)}
		</form.Subscribe>
	);
}
