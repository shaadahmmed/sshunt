import { createFormHook } from "@tanstack/react-form";
import {
	NumberInput,
	PasswordInput,
	SelectInput,
	TextareaInput,
	TextInput,
} from "#/components/form/input.form";
import { SubscribeButton } from "#/components/form/subscribe.form";
import { fieldContext, formContext } from ".";

export const { useAppForm, withFieldGroup, withForm } = createFormHook({
	fieldComponents: {
		NumberInput,
		PasswordInput,
		SelectInput,
		TextareaInput,
		TextInput,
	},
	formComponents: { SubscribeButton },
	fieldContext,
	formContext,
});
