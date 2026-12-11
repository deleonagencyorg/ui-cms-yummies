import {
  type ReactNode,
  type ReactElement,
  type KeyboardEvent,
  useState,
  useRef,
  useCallback,
  useId,
  Children,
  isValidElement,
} from 'react';
import { useTranslation } from 'react-i18next';
import './tabs.css';

/* ── Tab (child component) ── */

interface TabProps {
  value: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  children: ReactNode;
}

export function Tab({ children }: TabProps) {
  return <>{children}</>;
}

/* ── Tabs (parent component) ── */

interface TabsProps {
  children: ReactNode;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

function getTabElements(children: ReactNode): ReactElement<TabProps>[] {
  const tabs: ReactElement<TabProps>[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement<TabProps>(child) && child.type === Tab) {
      tabs.push(child);
    }
  });
  return tabs;
}

export function Tabs({
  children,
  defaultValue,
  value: controlledValue,
  onChange,
  className = '',
}: TabsProps) {
  const { t } = useTranslation();
  const uniqueId = useId();
  const tabElements = getTabElements(children);
  const firstTabValue = tabElements.length > 0 ? tabElements[0].props.value : '';

  const [internalValue, setInternalValue] = useState<string>(
    defaultValue ?? firstTabValue
  );

  const isControlled = controlledValue !== undefined;
  const activeValue = isControlled ? controlledValue : internalValue;

  const tabListRef = useRef<HTMLDivElement>(null);

  const handleTabSelect = useCallback(
    (tabValue: string) => {
      if (!isControlled) {
        setInternalValue(tabValue);
      }
      onChange?.(tabValue);
    },
    [isControlled, onChange]
  );

  const getEnabledTabs = useCallback((): HTMLButtonElement[] => {
    if (!tabListRef.current) return [];
    return Array.from(
      tabListRef.current.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]:not([disabled])'
      )
    );
  }, []);

  const focusTab = useCallback((button: HTMLButtonElement) => {
    button.focus();
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const enabledTabs = getEnabledTabs();
      if (enabledTabs.length === 0) return;

      const currentIndex = enabledTabs.findIndex(
        (btn) => btn === document.activeElement
      );
      if (currentIndex === -1) return;

      let nextIndex: number | null = null;

      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          nextIndex = (currentIndex + 1) % enabledTabs.length;
          break;
        case 'ArrowLeft':
          e.preventDefault();
          nextIndex =
            (currentIndex - 1 + enabledTabs.length) % enabledTabs.length;
          break;
        case 'Home':
          e.preventDefault();
          nextIndex = 0;
          break;
        case 'End':
          e.preventDefault();
          nextIndex = enabledTabs.length - 1;
          break;
        default:
          return;
      }

      if (nextIndex !== null) {
        focusTab(enabledTabs[nextIndex]);
      }
    },
    [getEnabledTabs, focusTab]
  );

  const activeTab = tabElements.find((tab) => tab.props.value === activeValue);

  const classes = ['tabs', className].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <div
        className="tabs__list"
        role="tablist"
        ref={tabListRef}
        onKeyDown={handleKeyDown}
        aria-label={t('tabs.ariaLabel')}
      >
        {tabElements.map((tab) => {
          const { value: tabValue, label, icon, disabled = false } = tab.props;
          const isActive = tabValue === activeValue;
          const tabId = `${uniqueId}-tab-${tabValue}`;
          const panelId = `${uniqueId}-panel-${tabValue}`;

          return (
            <button
              key={tabValue}
              id={tabId}
              className={[
                'tabs__tab',
                isActive && 'tabs__tab--active',
                disabled && 'tabs__tab--disabled',
              ]
                .filter(Boolean)
                .join(' ')}
              role="tab"
              type="button"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={disabled ? -1 : isActive ? 0 : -1}
              disabled={disabled}
              onClick={() => {
                if (!disabled) handleTabSelect(tabValue);
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                  e.preventDefault();
                  handleTabSelect(tabValue);
                }
              }}
              onFocus={() => {
                if (!disabled) handleTabSelect(tabValue);
              }}
            >
              {icon && (
                <span className="tabs__tab-icon" aria-hidden="true">
                  {icon}
                </span>
              )}
              <span className="tabs__tab-label">{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab && (
        <div
          id={`${uniqueId}-panel-${activeTab.props.value}`}
          className="tabs__panel"
          role="tabpanel"
          aria-labelledby={`${uniqueId}-tab-${activeTab.props.value}`}
          tabIndex={0}
        >
          {activeTab.props.children}
        </div>
      )}
    </div>
  );
}
