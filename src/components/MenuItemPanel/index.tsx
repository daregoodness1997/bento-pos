import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';

import { useStore } from 'context';
import { menuItemSchema } from 'schemas/forms';
import type { MenuItemValues } from 'schemas/forms';
import type { Department, MenuItem, MenuTone, RecipeLine } from 'types/store';
import { FormSelect } from '../form';
import { AppInput, Field, FormActions, SidePanel } from '../ui';

const toAmount = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const emptyMenuDraft = (category: Department): MenuItemValues => ({
  name: '',
  category,
  price: '',
  prepTime: '',
  badge: '',
  recipe: [{ itemId: '', quantity: '' }],
});

interface Props {
  open: boolean;
  onClose: () => void;
  editingItem?: MenuItem | null;
  defaultCategory?: Department;
}

export const MenuItemPanel = ({
  open,
  onClose,
  editingItem = null,
  defaultCategory,
}: Props) => {
  const { data, can, addMenuItem, updateMenuItem } = useStore();
  const canManageInventory = can('manageInventory');
  const { departments } = data.settings;
  const [firstDepartment] = departments;
  const selectedDepartment =
    defaultCategory && departments.includes(defaultCategory)
      ? defaultCategory
      : firstDepartment ?? '';
  const [tone, setTone] = useState<MenuTone>('signal');
  const form = useForm<MenuItemValues>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: emptyMenuDraft(selectedDepartment),
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'recipe',
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    setTone(editingItem?.tone ?? 'signal');
    form.reset(
      editingItem
        ? {
            name: editingItem.name,
            category: editingItem.category,
            price: String(editingItem.price),
            prepTime: String(editingItem.prepTime),
            badge: editingItem.badge ?? '',
            recipe: editingItem.recipe.slice(0, 3).map((line) => ({
              itemId: line.itemId,
              quantity: String(line.quantity),
            })),
          }
        : emptyMenuDraft(selectedDepartment),
    );
  }, [editingItem, form, open, selectedDepartment]);

  const handleSubmit = (values: MenuItemValues) => {
    if (!canManageInventory) {
      return;
    }

    const recipe: RecipeLine[] = values.recipe
      .filter((line) => line.itemId.trim() && Number(line.quantity) > 0)
      .slice(0, 3)
      .map((line) => ({
        itemId: line.itemId,
        quantity: toAmount(line.quantity),
      }));
    const input = {
      name: values.name.trim(),
      category: values.category,
      price: toAmount(values.price),
      prepTime: toAmount(values.prepTime),
      badge: values.badge.trim() || undefined,
      tone,
      recipe,
    };

    if (editingItem) {
      updateMenuItem(editingItem.id, input);
    } else {
      addMenuItem(input);
    }
    onClose();
  };

  if (!open || !canManageInventory) {
    return null;
  }

  return (
    <SidePanel
      label="Menu item"
      onClose={onClose}
      subtitle="Set price, department, and optional recipe."
      title={editingItem ? 'Edit menu item' : 'Add menu item'}
      variant="overlay"
    >
      <form className="admin-form" onSubmit={form.handleSubmit(handleSubmit)}>
        <div className="field-grid">
          <Field label="Name" error={form.formState.errors.name?.message}>
            <AppInput
              aria-label="Menu item name"
              type="text"
              {...form.register('name')}
            />
          </Field>
          <Field
            label="Department"
            error={form.formState.errors.category?.message}
          >
            <FormSelect
              control={form.control}
              label="Department"
              name="category"
              options={departments.map((department) => ({
                key: department,
                label: department,
              }))}
            />
          </Field>
          <Field label="Price" error={form.formState.errors.price?.message}>
            <AppInput
              aria-label="Price"
              min="0"
              step="0.01"
              type="number"
              {...form.register('price')}
            />
          </Field>
          <Field
            label="Prep time"
            hint="Minutes"
            error={form.formState.errors.prepTime?.message}
          >
            <AppInput
              aria-label="Prep time"
              min="0"
              step="1"
              type="number"
              {...form.register('prepTime')}
            />
          </Field>
          <Field
            label="Badge"
            hint="Optional menu label"
            error={form.formState.errors.badge?.message}
          >
            <AppInput
              aria-label="Badge"
              type="text"
              {...form.register('badge')}
            />
          </Field>
        </div>
        <div className="form-card">
          <div className="admin-toolbar">
            <div>
              <h3 className="panel-title">Recipe</h3>
              <p className="admin-note">
                Choose stock items and the quantity used per serving.
              </p>
            </div>
            <button
              className="secondary-button"
              disabled={fields.length >= 3}
              onClick={() => append({ itemId: '', quantity: '' })}
              type="button"
            >
              Add line
            </button>
          </div>
          {fields.length === 0 && (
            <p className="admin-note">No recipe lines added.</p>
          )}
          {fields.map((field, index) => (
            <div className="field-grid" key={field.id}>
              <Field
                label={`Ingredient ${index + 1}`}
                error={form.formState.errors.recipe?.[index]?.itemId?.message}
              >
                <FormSelect
                  control={form.control}
                  label={`Ingredient ${index + 1}`}
                  name={`recipe.${index}.itemId`}
                  options={[
                    { key: '', label: 'Choose item' },
                    ...data.inventory.map((item) => ({
                      key: item.id,
                      label: item.name,
                    })),
                  ]}
                  placeholder="Choose item"
                />
              </Field>
              <Field
                label="Quantity"
                error={form.formState.errors.recipe?.[index]?.quantity?.message}
              >
                <AppInput
                  aria-label="Quantity"
                  min="0"
                  step="any"
                  type="number"
                  {...form.register(`recipe.${index}.quantity`)}
                />
              </Field>
              <Field label="Actions">
                <button
                  className="icon-button"
                  onClick={() => remove(index)}
                  type="button"
                >
                  Remove
                </button>
              </Field>
            </div>
          ))}
        </div>
        <FormActions
          submitLabel={editingItem ? 'Save changes' : 'Add item'}
          secondaryLabel="Cancel"
          onSecondary={onClose}
        />
      </form>
    </SidePanel>
  );
};
