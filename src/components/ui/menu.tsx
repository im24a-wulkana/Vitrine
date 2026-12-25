"use client";

import { DropdownMenu } from "radix-ui";
import { cn } from "@/lib/utils";

/** A menu that grows out of its button. Radix handles the arrow keys, Enter, Escape and returning focus. */
export const Menu = DropdownMenu.Root;
export const MenuTrigger = DropdownMenu.Trigger;

export function MenuContent({ className, ...props }: React.ComponentProps<typeof DropdownMenu.Content>) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="end"
        sideOffset={4}
        collisionPadding={12}
        className={cn("menu z-50 max-h-(--radix-dropdown-menu-content-available-height) w-60 overflow-y-auto glass rounded-lg border p-1 text-sm text-popover-foreground outline-none", className)}
        {...props}
      />
    </DropdownMenu.Portal>
  );
}

export function MenuLabel({ className, ...props }: React.ComponentProps<typeof DropdownMenu.Label>) {
  return <DropdownMenu.Label className={cn("truncate px-3 py-2 text-muted-foreground", className)} {...props} />;
}

export function MenuItem({ className, ...props }: React.ComponentProps<typeof DropdownMenu.Item>) {
  return <DropdownMenu.Item className={cn("flex min-h-11 cursor-default items-center rounded-md px-3 outline-none select-none data-[disabled]:opacity-50 data-[highlighted]:bg-foreground/10", className)} {...props} />;
}
