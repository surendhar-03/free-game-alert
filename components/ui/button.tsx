import { Slot } from "radix-ui";
export function Button({
  asChild,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Tag = asChild ? Slot.Root : "button";
  return <Tag className="primary" {...props} />;
}
