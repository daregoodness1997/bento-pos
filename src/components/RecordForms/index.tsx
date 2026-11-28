import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';

import { useStore } from 'context';
import { customerSchema, expenseSchema } from 'schemas/forms';
import type {
  CustomerValues,
  DeliveryValues,
  ExpenseValues,
} from 'schemas/forms';
import { dateKey } from 'store/seed';
import { formatNaira } from 'utils/format';
import { FormDatePicker, FormSelect } from '../form';
import type { AppSelectOption } from '../ui';
import { AppInput, Field, FormActions } from '../ui';

const METHOD_OPTIONS: AppSelectOption[] = [
  { key: 'Cash', label: 'Cash' },
  { key: 'Transfer', label: 'Transfer' },
  { key: 'POS', label: 'POS' },
];

interface CustomerFormProps {
  onCreated?: (id: string) => void;
  onDone?: () => void;
  submitLabel?: string;
}

export const CustomerForm = ({
  onCreated,
  onDone,
  submitLabel = 'Add customer',
}: CustomerFormProps) => {
  const { can, addCustomer } = useStore();
  const form = useForm<CustomerValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: '', phone: '' },
  });

  const submit = (values: CustomerValues) => {
    if (!can('manageCustomers')) {
      return;
    }
    const id = addCustomer({
      name: values.name.trim(),
      phone: values.phone.trim(),
    });
    form.reset({ name: '', phone: '' });
    onCreated?.(id);
    onDone?.();
  };

  if (!can('manageCustomers')) {
    return null;
  }

  return (
    <form className="form-card admin-form" onSubmit={form.handleSubmit(submit)}>
      <div className="field-grid">
        <Field label="Name" error={form.formState.errors.name?.message}>
          <AppInput
            aria-label="Customer name"
            isRequired
            type="text"
            {...form.register('name')}
          />
        </Field>
        <Field label="Phone" error={form.formState.errors.phone?.message}>
          <AppInput
            aria-label="Customer phone"
            type="tel"
            {...form.register('phone')}
          />
        </Field>
      </div>
      <FormActions
        onSecondary={onDone}
        secondaryLabel="Cancel"
        submitLabel={submitLabel}
      />
    </form>
  );
};

CustomerForm.defaultProps = {
  onCreated: undefined,
  onDone: undefined,
  submitLabel: 'Add customer',
};

interface ExpenseFormProps {
  defaultDate?: string;
  onDone?: () => void;
  submitLabel?: string;
}

export const ExpenseForm = ({
  defaultDate,
  onDone,
  submitLabel = 'Add expense',
}: ExpenseFormProps) => {
  const { can, addExpense } = useStore();
  const form = useForm<ExpenseValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: '',
      description: '',
      amount: '',
      method: 'Cash',
      date: defaultDate ?? dateKey(),
    },
  });

  const submit = (values: ExpenseValues) => {
    if (!can('manageExpenses')) {
      return;
    }
    addExpense({
      category: values.category.trim(),
      description: values.description.trim(),
      amount: Number(values.amount),
      method: values.method,
      date: values.date,
    });
    form.reset({
      category: '',
      description: '',
      amount: '',
      method: 'Cash',
      date: defaultDate ?? dateKey(),
    });
    onDone?.();
  };

  if (!can('manageExpenses')) {
    return null;
  }

  return (
    <form className="admin-form" onSubmit={form.handleSubmit(submit)}>
      <div className="field-grid">
        <Field label="Category" error={form.formState.errors.category?.message}>
          <AppInput
            aria-label="Expense category"
            isRequired
            type="text"
            {...form.register('category')}
          />
        </Field>
        <Field label="Amount" error={form.formState.errors.amount?.message}>
          <AppInput
            aria-label="Expense amount"
            isRequired
            min="0.01"
            step="0.01"
            type="number"
            {...form.register('amount')}
          />
        </Field>
        <Field
          label="Description"
          error={form.formState.errors.description?.message}
        >
          <AppInput
            aria-label="Expense description"
            isRequired
            type="text"
            {...form.register('description')}
          />
        </Field>
        <Field label="Method" error={form.formState.errors.method?.message}>
          <FormSelect
            control={form.control}
            label="Method"
            name="method"
            options={METHOD_OPTIONS}
          />
        </Field>
        <Field label="Date" error={form.formState.errors.date?.message}>
          <FormDatePicker control={form.control} label="Date" name="date" />
        </Field>
      </div>
      <FormActions
        onSecondary={onDone}
        secondaryLabel="Cancel"
        submitLabel={submitLabel}
      />
    </form>
  );
};

ExpenseForm.defaultProps = {
  defaultDate: undefined,
  onDone: undefined,
  submitLabel: 'Add expense',
};

interface DeliveryFieldsProps {
  balance: number;
  form: UseFormReturn<DeliveryValues>;
  inventoryOptional?: boolean;
  inventoryOptions: AppSelectOption[];
  onCancel: () => void;
  onSubmit: (values: DeliveryValues) => void;
  submitLabel?: string;
  total: number;
  vendorOptions: AppSelectOption[];
}

export const DeliveryFields = ({
  balance,
  form,
  inventoryOptional = false,
  inventoryOptions,
  onCancel,
  onSubmit,
  submitLabel = 'Add delivery',
  total,
  vendorOptions,
}: DeliveryFieldsProps) => {
  const { errors } = form.formState;

  return (
    <form className="admin-form" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="field-grid">
        <Field error={errors.vendorId?.message} label="Vendor">
          <FormSelect
            control={form.control}
            isRequired
            label="Vendor"
            name="vendorId"
            options={vendorOptions}
            placeholder="Select vendor"
          />
        </Field>
        {inventoryOptional ? (
          <>
            <Field error={errors.item?.message} label="Item">
              <AppInput
                aria-label="Delivery item"
                isRequired
                type="text"
                {...form.register('item')}
              />
            </Field>
            <Field label="Linked inventory item">
              <FormSelect
                control={form.control}
                label="Linked inventory item"
                name="inventoryItemId"
                options={[
                  { key: '', label: 'Not linked' },
                  ...inventoryOptions,
                ]}
                placeholder="Not linked"
              />
            </Field>
          </>
        ) : (
          <Field error={errors.item?.message} label="Inventory item">
            <FormSelect
              control={form.control}
              isRequired
              label="Inventory item"
              name="inventoryItemId"
              options={inventoryOptions}
              placeholder="Select item"
            />
          </Field>
        )}
        <Field error={errors.date?.message} label="Date">
          <FormDatePicker control={form.control} label="Date" name="date" />
        </Field>
        <Field error={errors.quantity?.message} label="Quantity">
          <AppInput
            aria-label="Quantity"
            isRequired
            min="0.01"
            step="0.01"
            type="number"
            {...form.register('quantity')}
          />
        </Field>
        <Field error={errors.cost?.message} label="Unit cost">
          <AppInput
            aria-label="Unit cost"
            isRequired
            min="0"
            step="0.01"
            type="number"
            {...form.register('cost')}
          />
        </Field>
        <Field
          error={errors.amountPaid?.message}
          hint="Enter 0 to put the full total on the vendor's account."
          label="Amount paid now"
        >
          <AppInput
            aria-label="Amount paid now"
            isRequired
            min="0"
            step="0.01"
            type="number"
            {...form.register('amountPaid')}
          />
        </Field>
        <Field
          error={errors.payByDate?.message}
          hint="Optional"
          label="Pay-by date"
        >
          <FormDatePicker
            control={form.control}
            label="Pay-by date"
            name="payByDate"
          />
        </Field>
        <Field error={errors.invoice?.message} label="Invoice">
          <AppInput
            aria-label="Invoice"
            type="text"
            {...form.register('invoice')}
          />
        </Field>
      </div>
      <div className="metric-row">
        <span>Delivery total</span>
        <strong className="tabular">{formatNaira(total)}</strong>
      </div>
      <div className="metric-row">
        <span>Added to vendor balance</span>
        <strong className="tabular">{formatNaira(balance)}</strong>
      </div>
      <FormActions
        onSecondary={onCancel}
        secondaryLabel="Cancel"
        submitLabel={submitLabel}
      />
    </form>
  );
};

DeliveryFields.defaultProps = {
  inventoryOptional: false,
  submitLabel: 'Add delivery',
};
