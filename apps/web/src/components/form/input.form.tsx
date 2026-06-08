import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { Textarea } from "#/components/ui/textarea";
import { useFieldContext } from "#/hooks/form";

interface FieldInputProps {
	label?: string;
	placeholder?: string;
	type?: string;
	className?: string;
	autoComplete?: string;
	disabled?: boolean;
}

export function TextInput({
	label,
	placeholder,
	type,
	className,
	autoComplete,
	disabled,
}: FieldInputProps) {
	const field = useFieldContext<string>();
	const errors = field.state.meta.errors;
	const hasError = field.state.meta.isTouched && errors.length > 0;

	return (
		<div className="space-y-1.5">
			{label && <Label htmlFor={field.name}>{label}</Label>}
			<Input
				id={field.name}
				name={field.name}
				type={type}
				value={field.state.value}
				placeholder={placeholder}
				className={className}
				autoComplete={autoComplete}
				disabled={disabled}
				onChange={(e) => field.handleChange(e.target.value)}
				onBlur={field.handleBlur}
				aria-invalid={hasError}
			/>
			{hasError && (
				<p className="text-destructive text-xs">
					{errors[0]?.message ?? String(errors[0])}
				</p>
			)}
		</div>
	);
}

export function PasswordInput({
	label,
	placeholder,
	className,
	autoComplete,
}: FieldInputProps) {
	const field = useFieldContext<string>();
	const errors = field.state.meta.errors;
	const hasError = field.state.meta.isTouched && errors.length > 0;

	return (
		<div className="space-y-1.5">
			{label && <Label htmlFor={field.name}>{label}</Label>}
			<Input
				id={field.name}
				name={field.name}
				type="password"
				value={field.state.value}
				placeholder={placeholder}
				className={className}
				autoComplete={autoComplete}
				onChange={(e) => field.handleChange(e.target.value)}
				onBlur={field.handleBlur}
				aria-invalid={hasError}
			/>
			{hasError && (
				<p className="text-destructive text-xs">
					{errors[0]?.message ?? String(errors[0])}
				</p>
			)}
		</div>
	);
}

export function TextareaInput({
	label,
	placeholder,
	className,
	disabled,
}: Omit<FieldInputProps, "autoComplete">) {
	const field = useFieldContext<string>();
	const errors = field.state.meta.errors;
	const hasError = field.state.meta.isTouched && errors.length > 0;

	return (
		<div className="space-y-1.5">
			{label && <Label htmlFor={field.name}>{label}</Label>}
			<Textarea
				id={field.name}
				name={field.name}
				value={field.state.value ?? ""}
				placeholder={placeholder}
				className={className}
				rows={4}
				disabled={disabled}
				onChange={(e) => field.handleChange(e.target.value)}
				onBlur={field.handleBlur}
				aria-invalid={hasError}
			/>
			{hasError && (
				<p className="text-destructive text-xs">
					{errors[0]?.message ?? String(errors[0])}
				</p>
			)}
		</div>
	);
}

export function NumberInput({
	label,
	placeholder,
	className,
	disabled,
}: Omit<FieldInputProps, "autoComplete">) {
	const field = useFieldContext<number | null>();
	const errors = field.state.meta.errors;
	const hasError = field.state.meta.isTouched && errors.length > 0;

	return (
		<div className="space-y-1.5">
			{label && <Label htmlFor={field.name}>{label}</Label>}
			<Input
				id={field.name}
				name={field.name}
				type="number"
				value={field.state.value ?? ""}
				placeholder={placeholder}
				className={className}
				disabled={disabled}
				onChange={(e) => {
					const v = e.target.value;
					field.handleChange(v === "" ? null : Number(v));
				}}
				onBlur={field.handleBlur}
				aria-invalid={hasError}
			/>
			{hasError && (
				<p className="text-destructive text-xs">
					{errors[0]?.message ?? String(errors[0])}
				</p>
			)}
		</div>
	);
}

export interface SelectOption {
	label: string;
	value: string;
}

interface SelectInputProps {
	label?: string;
	placeholder?: string;
	options: SelectOption[];
	disabled?: boolean;
}

export function SelectInput({
	label,
	placeholder,
	options,
	disabled,
}: SelectInputProps) {
	const field = useFieldContext<string>();
	const errors = field.state.meta.errors;
	const hasError = field.state.meta.isTouched && errors.length > 0;

	return (
		<div className="space-y-1.5">
			{label && <Label htmlFor={field.name}>{label}</Label>}
			<Select
				value={field.state.value}
				disabled={disabled}
				onValueChange={(v) => field.handleChange(v)}
			>
				<SelectTrigger
					id={field.name}
					className={hasError ? "border-destructive" : undefined}
				>
					<SelectValue placeholder={placeholder ?? "Select…"} />
				</SelectTrigger>
				<SelectContent>
					{options.map((opt) => (
						<SelectItem key={opt.value} value={opt.value}>
							{opt.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			{hasError && (
				<p className="text-destructive text-xs">
					{errors[0]?.message ?? String(errors[0])}
				</p>
			)}
		</div>
	);
}
