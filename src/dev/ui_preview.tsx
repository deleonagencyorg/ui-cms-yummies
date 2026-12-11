import { useState, type ReactNode } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { Avatar } from '@/shared/components/atoms/avatar';
import { Badge } from '@/shared/components/atoms/badge';
import { Button } from '@/shared/components/atoms/button';
import { Card } from '@/shared/components/atoms/card';
import { Checkbox } from '@/shared/components/atoms/checkbox';
import { Chip } from '@/shared/components/atoms/chip';
import * as Icons from '@/shared/components/atoms/icons';
import { Input } from '@/shared/components/atoms/input';
import { Meter } from '@/shared/components/atoms/meter';
import { NativeSelect } from '@/shared/components/atoms/native_select';
import { Radio } from '@/shared/components/atoms/radio';
import { Skeleton } from '@/shared/components/atoms/skeleton';
import { Spinner } from '@/shared/components/atoms/spinner';
import { TextArea } from '@/shared/components/atoms/text_area';
import { Toggle } from '@/shared/components/atoms/toggle';
import { Tooltip } from '@/shared/components/atoms/tooltip';
import { BreadcrumbItem, Breadcrumbs } from '@/shared/components/molecules/breadcrumbs';
import { ColorInput } from '@/shared/components/molecules/color_input';
import { Dropdown, DropdownDivider, DropdownItem } from '@/shared/components/molecules/dropdown';
import { EmptyState } from '@/shared/components/molecules/empty_state';
import { PageHeader } from '@/shared/components/molecules/page_header';
import { PasswordInput } from '@/shared/components/molecules/password_input';
import { RowActions } from '@/shared/components/molecules/row_actions';
import { Segmented } from '@/shared/components/molecules/segmented';
import { Select } from '@/shared/components/molecules/select';
import { SmartSelect } from '@/shared/components/molecules/smart_select';
import { StatCard } from '@/shared/components/molecules/stat_card';
import { Tab, Tabs } from '@/shared/components/molecules/tabs';
import { ConfirmModal } from '@/shared/components/organisms/confirm_modal';
import { ClientDataTable, DataTable, NameCell, type ClientDataTableColumn } from '@/shared/components/organisms/data_table';
import { Modal } from '@/shared/components/organisms/modal';
import { SaveBar } from '@/shared/components/organisms/save_bar';

interface Row {
  id: number;
  name: string;
  code: string;
  status: 'published' | 'draft';
  items: number;
  updated: string;
}

const ROWS: Row[] = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  name: `Sample item ${i + 1}`,
  code: `sample-${i + 1}`,
  status: i % 3 === 0 ? 'draft' : 'published',
  items: (i * 37) % 100,
  updated: `2026-0${(i % 9) + 1}-12`,
}));

const OPTIONS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'].map((label) => ({ value: label.toLowerCase(), label }));
const noop = () => {};

const COLUMNS: ClientDataTableColumn<Row>[] = [
  { key: 'name', header: 'Name', value: (r) => r.name, render: (r) => <NameCell title={r.name} detail={r.code} /> },
  {
    key: 'status',
    header: 'Status',
    value: (r) => r.status,
    render: (r) => <Badge variant={r.status === 'published' ? 'success' : 'warning'} dot>{r.status}</Badge>,
  },
  { key: 'items', header: 'Items', type: 'number', align: 'right', value: (r) => r.items },
  { key: 'updated', header: 'Updated', type: 'date', value: (r) => r.updated },
  {
    key: 'actions',
    header: '',
    align: 'right',
    render: () => (
      <RowActions
        actions={[
          { label: 'Edit', icon: <Icons.EditIcon />, onClick: noop },
          { label: 'Delete', icon: <Icons.TrashIcon />, onClick: noop, danger: true },
        ]}
      />
    ),
  },
];

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card title={title}>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </Card>
  );
}

export default function UiPreview() {
  const { theme, toggleTheme } = useTheme();
  const [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [color, setColor] = useState('#1F7FC4');
  const [on, setOn] = useState(true);
  const [one, setOne] = useState('alpha');
  const [many, setMany] = useState<string[]>(['alpha', 'bravo']);
  const [open, setOpen] = useState<'form' | 'nested' | 'confirm' | null>(null);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 p-6">
      <PageHeader
        eyebrow={<Breadcrumbs><BreadcrumbItem href="#">CMS</BreadcrumbItem><BreadcrumbItem active>Components</BreadcrumbItem></Breadcrumbs>}
        title="Shared components"
        description="Every shared component and its states. Only in development."
        actions={<Button variant="secondary" onClick={toggleTheme} iconLeft={theme === 'dark' ? <Icons.SunIcon /> : <Icons.MoonIcon />}>Theme</Button>}
      />

      <Block title="Button">
        {(['primary', 'secondary', 'soft', 'ghost', 'danger'] as const).map((v) => <Button key={v} variant={v}>{v}</Button>)}
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
        <Button iconLeft={<Icons.PlusIcon />}>Icon</Button>
        <Button iconOnly variant="secondary" aria-label="Edit" iconLeft={<Icons.EditIcon />} />
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
      </Block>

      <Block title="Badge, chip, avatar, tooltip">
        {(['default', 'primary', 'success', 'warning', 'error'] as const).map((v) => <Badge key={v} variant={v} dot>{v}</Badge>)}
        <Chip>Static</Chip>
        <Chip selected onClick={noop}>Selected</Chip>
        <Chip onRemove={noop} removeLabel="Remove">Removable</Chip>
        <Avatar name="Sample User" size="sm" /><Avatar name="Sample User" /><Avatar name="Sample User" size="lg" round />
        <Tooltip content="A tooltip"><span className="text-sm underline">Hover me</span></Tooltip>
      </Block>

      <Card title="Fields">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input label="Text" placeholder="Placeholder" hint="A hint" />
          <Input label="With error" defaultValue="Wrong" error="This value is not valid" />
          <Input label="Disabled" defaultValue="Disabled" disabled />
          <Input label="Date" type="date" defaultValue="2026-01-31" />
          <Input label="Date and time" type="datetime-local" defaultValue="2026-01-31T10:30" />
          <Input label="Whole number" inputType="integer" defaultValue="12" />
          <PasswordInput label="Password" defaultValue="secret" />
          <NativeSelect label="Native select" defaultValue=""><option value="">Choose</option><option value="a">A</option></NativeSelect>
          <NativeSelect label="Native select, error" error="Required"><option>Choose</option></NativeSelect>
          <Select label="Select" options={OPTIONS} value={one} onChange={setOne} />
          <SmartSelect label="Smart select" searchable options={OPTIONS} value={one} onChange={(v) => setOne(v)} />
          <SmartSelect label="Smart select, several" searchable multiple options={OPTIONS} value={many} onChange={(v) => setMany(v)} />
          <ColorInput label="Color" value={color} onChange={setColor} clearLabel="Clear" />
          <TextArea label="Text area" placeholder="Write something" />
        </div>
      </Card>

      <Block title="Choices">
        <Toggle checked={on} onChange={setOn} label="Toggle" />
        <Toggle checked={false} label="Off" />
        <Toggle checked disabled label="Disabled" />
        <Checkbox label="Checkbox" description="With a description" defaultChecked />
        <Checkbox label="Some" indeterminate />
        <Checkbox label="Disabled" disabled />
        <Radio name="r" label="Radio A" defaultChecked />
        <Radio name="r" label="Radio B" />
        <Segmented label="View" value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
      </Block>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Products" value="1,204" detail="In every site" icon={<Icons.ProductsIcon />} />
        <StatCard label="Recipes" value="86" icon={<Icons.RecipesIcon />} />
        <StatCard label="Loading" value="" loading />
      </div>

      <Card title="Progress and loading">
        <Meter label="Storage" value={64} />
        <Meter label="Storage" value={92} tone="danger" />
        <div className="flex items-center gap-4"><Spinner /><Skeleton width={180} /><Skeleton variant="circular" width={34} height={34} /></div>
      </Card>

      <Card title="Tabs">
        <Tabs><Tab value="a" label="General">General content</Tab><Tab value="b" label="Languages">Languages content</Tab><Tab value="c" label="Disabled" disabled>-</Tab></Tabs>
      </Card>

      <ClientDataTable tableId="preview" prefix="a." columns={COLUMNS} data={ROWS} keyExtractor={(r) => String(r.id)} onRefresh={noop} />
      <DataTable tableId="preview-loading" columns={COLUMNS} data={[]} keyExtractor={(r) => String(r.id)} loading />
      <DataTable tableId="preview-error" columns={COLUMNS} data={[]} keyExtractor={(r) => String(r.id)} error onRetry={noop} />
      <DataTable tableId="preview-empty" columns={COLUMNS} data={[]} keyExtractor={(r) => String(r.id)} />

      <EmptyState icon={<Icons.BrandsIcon />} title="Nothing here yet" description="Create the first one to get started." action={<Button>Create</Button>} />

      <Block title="Overlays">
        <Button onClick={() => setOpen('form')}>Open form</Button>
        <Button variant="danger" onClick={() => setOpen('confirm')}>Delete</Button>
        <Dropdown trigger={<span className="text-sm">Menu</span>}>
          <DropdownItem onClick={noop}>Edit</DropdownItem><DropdownDivider /><DropdownItem danger onClick={noop}>Delete</DropdownItem>
        </Dropdown>
      </Block>

      <Block title="Icons">
        {Object.entries(Icons).map(([name, Icon]) => <span key={name} title={name}><Icon /></span>)}
      </Block>
      <SaveBar dirty onSave={noop} onReset={noop} />

      {(open === 'form' || open === 'nested') && (
        <Modal
          title="Edit item"
          description="Escape does not close a form."
          onClose={() => setOpen(null)}
          onSubmit={(e) => { e.preventDefault(); document.title = 'outer submitted'; }}
          footer={<><Button variant="ghost" onClick={() => setOpen(null)}>Cancel</Button><Button type="submit">Save</Button></>}
        >
          <Input label="Name" required />
          <NativeSelect label="Language" required defaultValue=""><option value="">Choose</option><option value="es">es</option></NativeSelect>
          <SmartSelect label="Inside a modal" searchable options={OPTIONS} value={one} onChange={(v) => setOne(v)} />
          <Button variant="secondary" onClick={() => setOpen('nested')}>Open another</Button>
          {open === 'nested' && (
            <Modal
              title="Second dialog"
              size="sm"
              dismissible
              onClose={() => setOpen('form')}
              onSubmit={(e) => { e.preventDefault(); setOpen('form'); }}
              footer={<Button type="submit">Done</Button>}
            >
              <Input label="Inner field" />
            </Modal>
          )}
        </Modal>
      )}
      <ConfirmModal open={open === 'confirm'} onClose={() => setOpen(null)} onConfirm={() => setOpen(null)} title="Delete item?" description="This cannot be undone." />
    </div>
  );
}
