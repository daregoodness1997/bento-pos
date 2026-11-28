import React, { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { DashboardLayout } from 'layouts';
import {
  AppCheckbox,
  AppInput,
  AppSelect,
  EmptyState,
  Field,
  FormActions,
  FormSelect,
  MenuItemPanel,
  PageHeader,
  Panel,
  RecordTable,
  SidePanel,
  StatTile,
} from 'components';
import type { TableColumn } from 'components';
import { useConfirm, useStore } from 'context';
import {
  inventoryItemSchema,
  openingBalancesSchema,
  userSchema,
} from 'schemas/forms';
import type {
  InventoryItemValues,
  OpeningBalancesValues,
  UserValues,
} from 'schemas/forms';
import { DEFAULT_DEPARTMENTS, DEFAULT_SETTINGS, dateKey } from 'store/seed';
import type {
  AppSettings,
  AppUser,
  Department,
  InventoryItem,
  MenuItem,
  Role,
  SaleRecord,
  Vendor,
} from 'types/store';
import { formatNaira } from 'utils/format';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'balances', label: 'Opening balances' },
  { id: 'departments', label: 'Departments' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'menu', label: 'Menu & prices' },
  { id: 'people', label: 'People & roles' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'sales', label: 'Sales' },
  { id: 'danger', label: 'Danger zone' },
] as const;

type TabId = (typeof TABS)[number]['id'];

interface Props {
  embedded?: boolean;
}

const ROLES: Role[] = ['Owner', 'Manager', 'Cashier', 'Auditor'];
const ROLE_OPTIONS = ROLES.map((role) => ({ key: role, label: role }));
const DEFAULT_PASSWORD = 'change-me';

type AccessLevel = 'Viewer' | 'Contributor' | 'Editor';

const ROLE_ACCESS: Record<Role, { access: AccessLevel; hint: string }> = {
  Owner: {
    access: 'Editor',
    hint: 'Full control, including people and roles',
  },
  Manager: {
    access: 'Editor',
    hint: 'Manage daily operations, stock, and records',
  },
  Cashier: {
    access: 'Contributor',
    hint: 'Take payments and record sales',
  },
  Auditor: {
    access: 'Viewer',
    hint: 'Read-only access to records and reports',
  },
};

type ChecklistItem = {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  tab: TabId;
};

const toAmount = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const balanceFormFromSettings = (
  settings: AppSettings,
): OpeningBalancesValues => ({
  storeName: settings.storeName,
  openingCash: String(settings.openingCash),
  openingBank: String(settings.openingBank),
  openingCustomerDebts: String(settings.openingCustomerDebts),
  openingVendorDebts: String(settings.openingVendorDebts),
});

const emptyInventoryDraft = (department: Department): InventoryItemValues => ({
  name: '',
  category: department,
  unit: '',
  openingStock: '',
  cost: '',
  reorderLevel: '',
  targetLevel: '',
});

const emptyUserDraft = (): UserValues => ({
  name: '',
  email: '',
  password: DEFAULT_PASSWORD,
  role: 'Cashier',
  pin: '',
});

const Setup = ({ embedded = false }: Props) => {
  const {
    data,
    currentUser,
    can,
    updateSettings,
    completeSetup,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    deleteMenuItem,
    addUser,
    updateUser,
    deleteUser,
    resetData,
  } = useStore();
  const confirmAction = useConfirm();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [inventoryPanelOpen, setInventoryPanelOpen] = useState(false);
  const [menuPanelOpen, setMenuPanelOpen] = useState(false);
  const [userPanelOpen, setUserPanelOpen] = useState(false);
  const [editingInventoryId, setEditingInventoryId] = useState<string | null>(
    null,
  );
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [departmentDraft, setDepartmentDraft] = useState<Department[]>(
    data.settings.departments,
  );
  const [customDepartment, setCustomDepartment] = useState('');
  const [userMessage, setUserMessage] = useState('');
  const defaultDepartment = data.settings.departments[0] ?? '';
  const departmentOptions = data.settings.departments.map((department) => ({
    key: department,
    label: department,
  }));

  const balanceForm = useForm<OpeningBalancesValues>({
    resolver: zodResolver(openingBalancesSchema),
    defaultValues: balanceFormFromSettings(data.settings),
  });
  const inventoryForm = useForm<InventoryItemValues>({
    resolver: zodResolver(inventoryItemSchema),
    defaultValues: emptyInventoryDraft(defaultDepartment),
  });
  const userForm = useForm<UserValues>({
    resolver: zodResolver(userSchema),
    defaultValues: emptyUserDraft(),
  });

  const canManageSettings = can('manageSettings');
  const canManageInventory = can('manageInventory');
  const canManageRoles = can('manageRoles');

  useEffect(() => {
    balanceForm.reset(balanceFormFromSettings(data.settings));
  }, [balanceForm, data.settings]);

  useEffect(() => {
    setDepartmentDraft(data.settings.departments);
  }, [data.settings.departments]);

  const checklist = useMemo<ChecklistItem[]>(() => {
    const storeName = data.settings.storeName.trim();
    const balancesEntered =
      data.settings.openingCash !== DEFAULT_SETTINGS.openingCash ||
      data.settings.openingBank !== DEFAULT_SETTINGS.openingBank ||
      data.settings.openingCustomerDebts !==
        DEFAULT_SETTINGS.openingCustomerDebts ||
      data.settings.openingVendorDebts !== DEFAULT_SETTINGS.openingVendorDebts;

    return [
      {
        id: 'users',
        label: 'Users configured',
        detail: `${data.users.length} account(s) on this register`,
        done: data.users.length > 0,
        tab: 'people',
      },
      {
        id: 'store-name',
        label: 'Store name set',
        detail: storeName || 'No store name yet',
        done: storeName.length > 0 && storeName !== DEFAULT_SETTINGS.storeName,
        tab: 'balances',
      },
      {
        id: 'balances',
        label: 'Opening balances entered',
        detail: `Cash ${formatNaira(data.settings.openingCash)} · Bank ${formatNaira(data.settings.openingBank)}`,
        done: balancesEntered,
        tab: 'balances',
      },
      {
        id: 'departments',
        label: 'Departments selected',
        detail: `${data.settings.departments.length} department(s) available`,
        done: data.settings.departments.length > 0,
        tab: 'departments',
      },
      {
        id: 'inventory',
        label: 'Inventory item added',
        detail: `${data.inventory.length} item(s) in stock`,
        done: data.inventory.length > 0,
        tab: 'inventory',
      },
      {
        id: 'menu',
        label: 'Menu item added',
        detail: `${data.menu.length} item(s) on the menu`,
        done: data.menu.length > 0,
        tab: 'menu',
      },
      {
        id: 'vendors',
        label: 'Vendor added',
        detail: `${data.vendors.length} vendor(s) available`,
        done: data.vendors.length > 0,
        tab: 'vendors',
      },
      {
        id: 'sales',
        label: 'Sale recorded',
        detail: `${data.sales.length} sale(s) in history`,
        done: data.sales.length > 0,
        tab: 'sales',
      },
    ];
  }, [data]);

  const completedSteps = checklist.filter((item) => item.done).length;
  const progress = Math.round((completedSteps / checklist.length) * 100);

  const inventoryNames = useMemo(
    () => new Map(data.inventory.map((item) => [item.id, item.name])),
    [data.inventory],
  );

  const handleBalanceSubmit = (values: OpeningBalancesValues) => {
    if (!canManageSettings) {
      return;
    }
    updateSettings({
      storeName: values.storeName.trim(),
      openingCash: toAmount(values.openingCash),
      openingBank: toAmount(values.openingBank),
      openingCustomerDebts: toAmount(values.openingCustomerDebts),
      openingVendorDebts: toAmount(values.openingVendorDebts),
    });
  };

  const toggleDefaultDepartment = (department: Department) => {
    setDepartmentDraft((current) =>
      current.includes(department)
        ? current.filter((entry) => entry !== department)
        : [...current, department],
    );
  };

  const addCustomDepartment = () => {
    const name = customDepartment.trim();
    if (
      !name ||
      departmentDraft.some(
        (entry) => entry.toLowerCase() === name.toLowerCase(),
      )
    ) {
      return;
    }
    setDepartmentDraft((current) => [...current, name]);
    setCustomDepartment('');
  };

  const saveDepartments = () => {
    if (!canManageSettings || departmentDraft.length === 0) {
      return;
    }
    updateSettings({ departments: departmentDraft });
  };

  const resetInventoryDraft = () => {
    setEditingInventoryId(null);
    setInventoryPanelOpen(false);
    inventoryForm.reset(emptyInventoryDraft(defaultDepartment));
  };

  const openInventoryCreate = () => {
    if (!canManageInventory) return;
    setEditingInventoryId(null);
    inventoryForm.reset(emptyInventoryDraft(defaultDepartment));
    setInventoryPanelOpen(true);
  };

  const startInventoryEdit = (item: InventoryItem) => {
    if (!canManageInventory) {
      return;
    }
    setEditingInventoryId(item.id);
    inventoryForm.reset({
      name: item.name,
      category: item.category,
      unit: item.unit,
      openingStock: String(item.openingStock),
      cost: String(item.cost),
      reorderLevel: String(item.reorderLevel),
      targetLevel: String(item.targetLevel),
    });
    setInventoryPanelOpen(true);
  };

  const handleInventorySubmit = (values: InventoryItemValues) => {
    if (!canManageInventory) {
      return;
    }
    const input = {
      name: values.name.trim(),
      category: values.category,
      unit: values.unit.trim() || 'units',
      openingStock: toAmount(values.openingStock),
      cost: toAmount(values.cost),
      reorderLevel: toAmount(values.reorderLevel),
      targetLevel: toAmount(values.targetLevel),
    };
    if (editingInventoryId) {
      updateInventoryItem(editingInventoryId, input);
    } else {
      addInventoryItem(input);
    }
    resetInventoryDraft();
  };

  const closeMenuPanel = () => {
    setEditingMenu(null);
    setMenuPanelOpen(false);
  };

  const openMenuCreate = () => {
    if (!canManageInventory) return;
    setEditingMenu(null);
    setMenuPanelOpen(true);
  };

  const startMenuEdit = (item: MenuItem) => {
    if (!canManageInventory) {
      return;
    }
    setEditingMenu(item);
    setMenuPanelOpen(true);
  };

  const handleRoleChange = async (id: string, role: Role) => {
    if (!canManageRoles) {
      return;
    }
    const name = data.users.find((user) => user.id === id)?.name ?? 'teammate';
    if (
      !(await confirmAction(`Change ${name}'s role to ${role}?`, {
        title: 'Change role?',
        confirmLabel: 'Change role',
        tone: 'primary',
      }))
    ) {
      return;
    }
    updateUser(id, { role });
  };

  const handleDeleteUser = async (id: string) => {
    if (!canManageRoles || currentUser?.id === id) {
      return;
    }
    const name = data.users.find((user) => user.id === id)?.name ?? 'teammate';
    if (
      !(await confirmAction(`Remove ${name} from this register?`, {
        title: 'Remove teammate?',
        confirmLabel: 'Remove',
      }))
    ) {
      return;
    }
    deleteUser(id);
  };

  const handleDeleteInventory = async (id: string, name: string) => {
    if (
      !(await confirmAction(`Delete inventory item ${name}?`, {
        title: 'Delete inventory item?',
        confirmLabel: 'Delete',
      }))
    ) {
      return;
    }
    deleteInventoryItem(id);
  };

  const handleDeleteMenu = async (id: string, name: string) => {
    if (
      !(await confirmAction(`Delete menu item ${name}?`, {
        title: 'Delete menu item?',
        confirmLabel: 'Delete',
      }))
    ) {
      return;
    }
    deleteMenuItem(id);
  };

  const handleUserSubmit = (values: UserValues) => {
    if (!canManageRoles) {
      return;
    }
    const name = values.name.trim();
    const email = values.email.trim();
    addUser({
      name,
      email,
      password: DEFAULT_PASSWORD,
      role: values.role,
      pin: values.pin,
    });
    userForm.reset(emptyUserDraft());
    setUserPanelOpen(false);
    setUserMessage(`${name} added as ${values.role}.`);
  };

  const handleReset = async () => {
    if (!canManageSettings) {
      return;
    }
    if (
      await confirmAction(
        'Reset all data on this device? This cannot be undone.',
        { title: 'Reset register data?', confirmLabel: 'Reset data' },
      )
    ) {
      resetData();
    }
  };

  const inventoryColumns: TableColumn<InventoryItem>[] = [
    { key: 'name', label: 'Item' },
    { key: 'category', label: 'Department' },
    { key: 'unit', label: 'Unit' },
    { key: 'openingStock', label: 'Opening stock', align: 'right' },
    {
      key: 'cost',
      label: 'Cost',
      align: 'right',
      render: (item) => formatNaira(item.cost),
    },
    { key: 'reorderLevel', label: 'Reorder', align: 'right' },
    { key: 'targetLevel', label: 'Target', align: 'right' },
    {
      key: 'actions',
      label: '',
      render: (item) => (
        <div className="stock-item__actions">
          <button
            className="icon-button"
            disabled={!canManageInventory}
            onClick={() => startInventoryEdit(item)}
            type="button"
          >
            Edit
          </button>
          <button
            className="icon-button"
            disabled={!canManageInventory}
            onClick={() => handleDeleteInventory(item.id, item.name)}
            type="button"
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  const menuColumns: TableColumn<MenuItem>[] = [
    { key: 'name', label: 'Item' },
    { key: 'category', label: 'Department' },
    {
      key: 'price',
      label: 'Price',
      align: 'right',
      render: (item) => formatNaira(item.price),
    },
    { key: 'prepTime', label: 'Prep (min)', align: 'right' },
    { key: 'badge', label: 'Badge', render: (item) => item.badge ?? '—' },
    {
      key: 'recipe',
      label: 'Recipe',
      render: (item) =>
        item.recipe.length === 0
          ? 'No recipe'
          : item.recipe
              .map(
                (line) =>
                  `${inventoryNames.get(line.itemId) ?? 'Item'} × ${line.quantity}`,
              )
              .join(', '),
    },
    {
      key: 'actions',
      label: '',
      render: (item) => (
        <div className="stock-item__actions">
          <button
            className="icon-button"
            disabled={!canManageInventory}
            onClick={() => startMenuEdit(item)}
            type="button"
          >
            Edit
          </button>
          <button
            className="icon-button"
            disabled={!canManageInventory}
            onClick={() => handleDeleteMenu(item.id, item.name)}
            type="button"
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  const userColumns: TableColumn<AppUser>[] = [
    {
      key: 'name',
      label: 'Name',
      render: (user) => (
        <span>
          {user.name}
          {user.id === currentUser?.id ? ' (you)' : ''}
        </span>
      ),
    },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (user) => (
        <AppSelect
          aria-label={`Role for ${user.name}`}
          isDisabled={!canManageRoles}
          options={ROLE_OPTIONS}
          value={user.role}
          onValueChange={(value) => handleRoleChange(user.id, value as Role)}
        />
      ),
    },
    {
      key: 'access',
      label: 'Access',
      render: (user) => {
        const { access } = ROLE_ACCESS[user.role];
        let badgeClass = 'badge';

        if (access === 'Editor') {
          badgeClass = 'badge badge--good';
        } else if (access === 'Contributor') {
          badgeClass = 'badge badge--warn';
        }
        return (
          <div>
            <span className={badgeClass}>{access}</span>
            <small style={{ display: 'block', marginTop: 4 }}>
              {ROLE_ACCESS[user.role].hint}
            </small>
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: '',
      render: (user) => (
        <button
          className="icon-button"
          disabled={!canManageRoles || user.id === currentUser?.id}
          onClick={() => handleDeleteUser(user.id)}
          type="button"
        >
          Remove
        </button>
      ),
    },
  ];

  const vendorColumns: TableColumn<Vendor>[] = [
    { key: 'name', label: 'Vendor' },
    { key: 'phone', label: 'Phone' },
    { key: 'supplies', label: 'Supplies' },
    { key: 'termsDays', label: 'Terms (days)', align: 'right' },
  ];

  const salesColumns: TableColumn<SaleRecord>[] = [
    { key: 'id', label: 'Sale' },
    { key: 'date', label: 'Date' },
    { key: 'time', label: 'Time' },
    { key: 'items', label: 'Items' },
    {
      key: 'total',
      label: 'Total',
      align: 'right',
      render: (sale) => formatNaira(sale.total),
    },
    { key: 'tender', label: 'Tender' },
    { key: 'status', label: 'Status' },
  ];

  const content = (
    <>
      {!embedded && (
        <PageHeader
          title="Setup"
          subtitle={`Get the register ready for service. ${completedSteps} of ${checklist.length} checks complete · ${dateKey()}.`}
        />
      )}

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Setup sections">
          {TABS.map((tab) => (
            <button
              className={activeTab === tab.id ? 'is-active' : ''}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="settings-sections">
          {activeTab === 'overview' && (
            <>
              <Panel
                title="Setup checklist"
                subtitle="Work through these checks before the next shift."
              >
                <div className="stat-grid">
                  <StatTile
                    label="Progress"
                    value={`${completedSteps} / ${checklist.length}`}
                    hint={`${progress}% ready`}
                    tone={
                      completedSteps === checklist.length
                        ? 'positive'
                        : 'default'
                    }
                  />
                  <StatTile
                    label="Opening cash"
                    value={formatNaira(data.settings.openingCash)}
                    hint="Float in the drawer"
                  />
                  <StatTile
                    label="Opening bank"
                    value={formatNaira(data.settings.openingBank)}
                    hint="Starting transfer balance"
                  />
                </div>
                <div
                  aria-label="Setup progress"
                  aria-valuemax={checklist.length}
                  aria-valuemin={0}
                  aria-valuenow={completedSteps}
                  className="progress-track"
                  role="progressbar"
                >
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="checklist">
                  {checklist.map((item) => (
                    <div
                      className={`checklist__item ${item.done ? 'is-complete' : ''}`}
                      key={item.id}
                    >
                      <span className="checklist__mark">
                        {item.done ? '✓' : '·'}
                      </span>
                      <span style={{ flex: 1 }}>
                        <strong>{item.label}</strong>
                        <small style={{ display: 'block' }}>
                          {item.detail}
                        </small>
                      </span>
                      <button
                        className="link-button"
                        onClick={() => setActiveTab(item.tab)}
                        type="button"
                      >
                        {item.done ? 'Review' : 'Set up'}
                      </button>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel
                title="Sharing access"
                subtitle="Give each teammate the least access they need."
              >
                <p className="admin-note">
                  Viewer for auditors, Contributor for cashiers, Editor for
                  managers — then assign the role here.
                </p>
                <button
                  className="link-button"
                  onClick={() => setActiveTab('people')}
                  type="button"
                >
                  Assign roles
                </button>
              </Panel>
            </>
          )}

          {activeTab === 'balances' && (
            <Panel
              title="Opening balances"
              subtitle="Set the starting figures for this register."
              actions={
                <span className="badge">
                  {canManageSettings ? 'Editable' : 'View only'}
                </span>
              }
            >
              {!canManageSettings && (
                <EmptyState
                  title="View only"
                  message="You can view the opening figures, but only someone with manageSettings access can change them."
                />
              )}
              <div className="stat-grid">
                <StatTile
                  label="Cash"
                  value={formatNaira(data.settings.openingCash)}
                />
                <StatTile
                  label="Bank"
                  value={formatNaira(data.settings.openingBank)}
                />
                <StatTile
                  label="Customer debts"
                  value={formatNaira(data.settings.openingCustomerDebts)}
                />
                <StatTile
                  label="Vendor debts"
                  value={formatNaira(data.settings.openingVendorDebts)}
                />
              </div>
              {canManageSettings && (
                <form
                  className="admin-form"
                  onSubmit={balanceForm.handleSubmit(handleBalanceSubmit)}
                >
                  <div className="field-grid">
                    <Field
                      label="Store name"
                      error={balanceForm.formState.errors.storeName?.message}
                    >
                      <AppInput
                        aria-label="Store name"
                        type="text"
                        {...balanceForm.register('storeName')}
                      />
                    </Field>
                    <Field
                      label="Opening cash"
                      hint="Notes and coins on hand"
                      error={balanceForm.formState.errors.openingCash?.message}
                    >
                      <AppInput
                        aria-label="Opening cash"
                        min="0"
                        step="0.01"
                        type="number"
                        {...balanceForm.register('openingCash')}
                      />
                    </Field>
                    <Field
                      label="Opening bank"
                      hint="Starting account balance"
                      error={balanceForm.formState.errors.openingBank?.message}
                    >
                      <AppInput
                        aria-label="Opening bank"
                        min="0"
                        step="0.01"
                        type="number"
                        {...balanceForm.register('openingBank')}
                      />
                    </Field>
                    <Field
                      label="Opening customer debts"
                      error={
                        balanceForm.formState.errors.openingCustomerDebts
                          ?.message
                      }
                    >
                      <AppInput
                        aria-label="Opening customer debts"
                        min="0"
                        step="0.01"
                        type="number"
                        {...balanceForm.register('openingCustomerDebts')}
                      />
                    </Field>
                    <Field
                      label="Opening vendor debts"
                      error={
                        balanceForm.formState.errors.openingVendorDebts?.message
                      }
                    >
                      <AppInput
                        aria-label="Opening vendor debts"
                        min="0"
                        step="0.01"
                        type="number"
                        {...balanceForm.register('openingVendorDebts')}
                      />
                    </Field>
                  </div>
                  <FormActions submitLabel="Save balances" />
                </form>
              )}
            </Panel>
          )}

          {activeTab === 'departments' && (
            <Panel
              subtitle="Choose the sections your register uses for menu, stock, and sales."
              title="Departments"
            >
              {canManageSettings ? (
                <form
                  className="admin-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveDepartments();
                  }}
                >
                  <div className="form-card">
                    <div className="admin-toolbar">
                      <div>
                        <h3 className="panel-title">Default departments</h3>
                        <p className="admin-note">
                          Select any built-in departments to use.
                        </p>
                      </div>
                    </div>
                    <div className="department-options">
                      {DEFAULT_DEPARTMENTS.map((department) => (
                        <AppCheckbox
                          aria-label={`Use ${department} department`}
                          isSelected={departmentDraft.includes(department)}
                          key={department}
                          onValueChange={() =>
                            toggleDefaultDepartment(department)
                          }
                        >
                          {department}
                        </AppCheckbox>
                      ))}
                    </div>
                  </div>

                  <div className="form-card">
                    <div className="admin-toolbar">
                      <div>
                        <h3 className="panel-title">Custom departments</h3>
                        <p className="admin-note">
                          Add departments specific to this store.
                        </p>
                      </div>
                      <button
                        className="secondary-button"
                        disabled={!customDepartment.trim()}
                        onClick={addCustomDepartment}
                        type="button"
                      >
                        Add
                      </button>
                    </div>
                    <AppInput
                      aria-label="Custom department name"
                      onChange={(event) =>
                        setCustomDepartment(event.target.value)
                      }
                      placeholder="e.g. Kitchen"
                      type="text"
                      value={customDepartment}
                    />
                    <div className="department-chips">
                      {departmentDraft.length === 0 && (
                        <p className="admin-note">
                          Select at least one department.
                        </p>
                      )}
                      {departmentDraft.map((department) => (
                        <span className="department-chip" key={department}>
                          {department}
                          <button
                            aria-label={`Remove ${department}`}
                            className="text-button"
                            onClick={() =>
                              setDepartmentDraft((current) =>
                                current.filter((entry) => entry !== department),
                              )
                            }
                            type="button"
                          >
                            Remove
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <FormActions
                    onSecondary={() =>
                      setDepartmentDraft(data.settings.departments)
                    }
                    secondaryLabel="Reset"
                    submitLabel="Save departments"
                  />
                </form>
              ) : (
                <p className="admin-note">
                  You have view-only access to department settings.
                </p>
              )}
            </Panel>
          )}

          {activeTab === 'inventory' && (
            <Panel
              title="Inventory"
              subtitle="Track what is in stock and when to reorder."
              actions={
                canManageInventory ? (
                  <button
                    className="primary-button"
                    onClick={openInventoryCreate}
                    type="button"
                  >
                    Add item
                  </button>
                ) : (
                  <span className="badge">View only</span>
                )
              }
            >
              {!canManageInventory && (
                <EmptyState
                  title="View only"
                  message="You can view inventory, but you need manageInventory access to add, edit, or remove items."
                />
              )}
              <RecordTable
                columns={inventoryColumns}
                rows={data.inventory}
                getKey={(item) => item.id}
                emptyTitle="No inventory yet"
                emptyMessage="Add your first stock item."
              />
              {inventoryPanelOpen && canManageInventory && (
                <SidePanel
                  label="Inventory item"
                  onClose={resetInventoryDraft}
                  subtitle="Set units and stock thresholds used across the app."
                  title={
                    editingInventoryId
                      ? 'Edit inventory item'
                      : 'Add inventory item'
                  }
                  variant="overlay"
                >
                  <form
                    className="admin-form"
                    onSubmit={inventoryForm.handleSubmit(handleInventorySubmit)}
                  >
                    <div className="field-grid">
                      <Field
                        label="Name"
                        error={inventoryForm.formState.errors.name?.message}
                      >
                        <AppInput
                          aria-label="Inventory item name"
                          type="text"
                          {...inventoryForm.register('name')}
                        />
                      </Field>
                      <Field
                        label="Department"
                        error={inventoryForm.formState.errors.category?.message}
                      >
                        <FormSelect
                          control={inventoryForm.control}
                          label="Department"
                          name="category"
                          options={departmentOptions}
                        />
                      </Field>
                      <Field
                        label="Unit"
                        hint="e.g. kg, pieces, litres"
                        error={inventoryForm.formState.errors.unit?.message}
                      >
                        <AppInput
                          aria-label="Unit"
                          type="text"
                          {...inventoryForm.register('unit')}
                        />
                      </Field>
                      <Field
                        label="Opening stock"
                        error={
                          inventoryForm.formState.errors.openingStock?.message
                        }
                      >
                        <AppInput
                          aria-label="Opening stock"
                          min="0"
                          step="any"
                          type="number"
                          {...inventoryForm.register('openingStock')}
                        />
                      </Field>
                      <Field
                        label="Cost"
                        error={inventoryForm.formState.errors.cost?.message}
                      >
                        <AppInput
                          aria-label="Cost"
                          min="0"
                          step="0.01"
                          type="number"
                          {...inventoryForm.register('cost')}
                        />
                      </Field>
                      <Field
                        label="Reorder level"
                        error={
                          inventoryForm.formState.errors.reorderLevel?.message
                        }
                      >
                        <AppInput
                          aria-label="Reorder level"
                          min="0"
                          step="any"
                          type="number"
                          {...inventoryForm.register('reorderLevel')}
                        />
                      </Field>
                      <Field
                        label="Target level"
                        error={
                          inventoryForm.formState.errors.targetLevel?.message
                        }
                      >
                        <AppInput
                          aria-label="Target level"
                          min="0"
                          step="any"
                          type="number"
                          {...inventoryForm.register('targetLevel')}
                        />
                      </Field>
                    </div>
                    <FormActions
                      submitLabel={
                        editingInventoryId ? 'Save changes' : 'Add item'
                      }
                      secondaryLabel="Cancel"
                      onSecondary={resetInventoryDraft}
                    />
                  </form>
                </SidePanel>
              )}
            </Panel>
          )}

          {activeTab === 'menu' && (
            <Panel
              title="Menu / POS items"
              subtitle="Set prices and link each dish to up to three stock items."
              actions={
                canManageInventory ? (
                  <button
                    className="primary-button"
                    onClick={openMenuCreate}
                    type="button"
                  >
                    Add item
                  </button>
                ) : (
                  <span className="badge">View only</span>
                )
              }
            >
              {!canManageInventory && (
                <EmptyState
                  title="View only"
                  message="You can view prices and recipes, but you need manageInventory access to change them."
                />
              )}
              <RecordTable
                columns={menuColumns}
                rows={data.menu}
                getKey={(item) => item.id}
                emptyTitle="No menu items yet"
                emptyMessage="Add your first menu/POS item."
              />
              <MenuItemPanel
                editingItem={editingMenu}
                onClose={closeMenuPanel}
                open={menuPanelOpen}
              />
            </Panel>
          )}

          {activeTab === 'people' && (
            <>
              <Panel
                title="People & roles"
                subtitle={`Signed in as ${currentUser?.name ?? 'no one'} (${currentUser?.role ?? 'none'}).`}
                actions={
                  canManageRoles ? (
                    <button
                      className="primary-button"
                      onClick={() => {
                        setUserMessage('');
                        userForm.reset(emptyUserDraft());
                        setUserPanelOpen(true);
                      }}
                      type="button"
                    >
                      Add teammate
                    </button>
                  ) : (
                    <span className="badge">View only</span>
                  )
                }
              >
                {!canManageRoles && (
                  <EmptyState
                    title="View only"
                    message="Managers can view roles here, but only an Owner can add people, change roles, or remove accounts."
                  />
                )}
                {userMessage && <p className="pin-message">{userMessage}</p>}
                <RecordTable
                  columns={userColumns}
                  rows={data.users}
                  getKey={(user) => user.id}
                  emptyTitle="No users yet"
                  emptyMessage="Add an Owner so this register can be managed."
                />
              </Panel>

              {userPanelOpen && canManageRoles && (
                <SidePanel
                  label="Teammate"
                  onClose={() => {
                    userForm.reset(emptyUserDraft());
                    setUserPanelOpen(false);
                  }}
                  subtitle="New accounts get a temporary password."
                  title="Add a teammate"
                  variant="overlay"
                >
                  <form
                    className="admin-form"
                    onSubmit={userForm.handleSubmit(handleUserSubmit)}
                  >
                    <div className="field-grid">
                      <Field
                        label="Name"
                        error={userForm.formState.errors.name?.message}
                      >
                        <AppInput
                          aria-label="User name"
                          type="text"
                          {...userForm.register('name')}
                        />
                      </Field>
                      <Field
                        label="Email"
                        error={userForm.formState.errors.email?.message}
                      >
                        <AppInput
                          aria-label="User email"
                          type="email"
                          {...userForm.register('email')}
                        />
                      </Field>
                      <Field
                        label="Password"
                        hint="Temporary password assigned on creation"
                      >
                        <AppInput
                          aria-label="Password"
                          isDisabled
                          type="text"
                          value={DEFAULT_PASSWORD}
                        />
                      </Field>
                      <Field
                        label="Role"
                        hint={ROLE_ACCESS[userForm.watch('role')].hint}
                        error={userForm.formState.errors.role?.message}
                      >
                        <FormSelect
                          control={userForm.control}
                          label="Role"
                          name="role"
                          options={ROLE_OPTIONS}
                        />
                      </Field>
                      <Field
                        label="PIN"
                        hint="Four digits used to unlock"
                        error={userForm.formState.errors.pin?.message}
                      >
                        <AppInput
                          aria-label="PIN"
                          inputMode="numeric"
                          maxLength={4}
                          type="password"
                          {...userForm.register('pin')}
                        />
                      </Field>
                    </div>
                    <FormActions
                      submitLabel="Add user"
                      secondaryLabel="Cancel"
                      onSecondary={() => {
                        userForm.reset(emptyUserDraft());
                        setUserPanelOpen(false);
                      }}
                    />
                  </form>
                </SidePanel>
              )}
            </>
          )}

          {activeTab === 'vendors' && (
            <Panel
              title="Vendors"
              subtitle="Suppliers already available on this register."
            >
              <RecordTable
                columns={vendorColumns}
                rows={data.vendors}
                getKey={(vendor) => vendor.id}
                emptyTitle="No vendors yet"
                emptyMessage="Add a vendor from the Vendors page."
              />
            </Panel>
          )}

          {activeTab === 'sales' && (
            <Panel
              title="Sales"
              subtitle="Recorded transactions available in history."
            >
              <RecordTable
                columns={salesColumns}
                rows={data.sales}
                getKey={(sale) => sale.id}
                emptyTitle="No sales yet"
                emptyMessage="Take a payment on the point of sale page."
              />
            </Panel>
          )}

          {activeTab === 'danger' && (
            <Panel
              title="Danger zone"
              subtitle="This affects every record stored on this device."
            >
              {!canManageSettings && (
                <EmptyState
                  title="View only"
                  message="You need manageSettings access to reset the register."
                />
              )}
              <div className="metric-row">
                <span>
                  Remove all local register data and start fresh on this device.
                </span>
                <button
                  className="secondary-button"
                  disabled={!canManageSettings}
                  onClick={handleReset}
                  type="button"
                >
                  Reset data
                </button>
              </div>
            </Panel>
          )}

          {!embedded && canManageSettings && (
            <Panel
              title="Finish setup"
              subtitle={
                data.settings.setupComplete
                  ? 'Setup is complete. You can continue using the register.'
                  : 'Complete setup to unlock the rest of the register.'
              }
            >
              <div className="admin-toolbar">
                <span className="badge">
                  {completedSteps} of {checklist.length} checks complete
                </span>
                <button
                  className="primary-button"
                  onClick={() => {
                    completeSetup();
                    navigate('/app');
                  }}
                  type="button"
                >
                  {data.settings.setupComplete
                    ? 'Go to dashboard'
                    : 'Complete setup'}
                </button>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );

  return embedded ? content : <DashboardLayout>{content}</DashboardLayout>;
};

Setup.defaultProps = {
  embedded: false,
};

export default Setup;
