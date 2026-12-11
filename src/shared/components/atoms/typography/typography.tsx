import { type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import './typography.css';

/* ── Shared types ── */

interface TypographyProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}

/* ── Factory helper ── */

function createTypographyComponent(
  defaultTag: ElementType,
  cssClass: string,
  displayName: string
) {
  function TypographyComponent({
    as,
    className = '',
    children,
    ...rest
  }: TypographyProps) {
    const Tag = as ?? defaultTag;
    const classes = [cssClass, className].filter(Boolean).join(' ');

    return (
      <Tag className={classes} {...rest}>
        {children}
      </Tag>
    );
  }

  TypographyComponent.displayName = displayName;
  return TypographyComponent;
}

/* ── Heading components ── */

export const H1 = createTypographyComponent('h1', 'typo typo--h1', 'H1');
export const H2 = createTypographyComponent('h2', 'typo typo--h2', 'H2');
export const H3 = createTypographyComponent('h3', 'typo typo--h3', 'H3');
export const H4 = createTypographyComponent('h4', 'typo typo--h4', 'H4');
export const H5 = createTypographyComponent('h5', 'typo typo--h5', 'H5');
export const H6 = createTypographyComponent('h6', 'typo typo--h6', 'H6');

/* ── Body text components ── */

export const Text = createTypographyComponent('p', 'typo typo--text', 'Text');
export const Lead = createTypographyComponent('p', 'typo typo--lead', 'Lead');
export const Caption = createTypographyComponent('span', 'typo typo--caption', 'Caption');
export const Small = createTypographyComponent('small', 'typo typo--small', 'Small');
