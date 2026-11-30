import { Children, isValidElement, type ReactNode } from 'react'
import { Text, type TextProps, type TextStyle, type StyleProp } from 'react-native'
import { useLanguage, toBengali } from '../../lib/i18n'
import { colors, fonts, type as scale } from '../../lib/theme'

/*
 * All text goes through <T>. It carries the brand type scale (variant = the
 * web's .mk-* class) and, with Bengali on, swaps each string child for the
 * web dictionary's Bengali — the same per-text-node swap the web's
 * LanguageProvider does in the DOM. noBn leaves it in English (names, numbers).
 *
 * Never set fontWeight: Clear Sans is Regular only.
 */

export type Variant = keyof typeof scale

type Props = TextProps & {
  variant?: Variant
  color?: string
  size?: number
  /* Bengali script: Noto Sans Bengali with the matra's line-height */
  bn?: boolean
  noBn?: boolean
  style?: StyleProp<TextStyle>
  children?: ReactNode
}

export function T({ variant = 'body', color, size, bn, noBn, style, children, ...rest }: Props) {
  const { lang } = useLanguage()
  const swap = lang === 'bn' && !noBn
  const content = swap
    ? Children.map(children, (child) => (typeof child === 'string' ? toBengali(child) : child))
    : children
  const base = scale[variant] as TextStyle
  const sized = size ? { fontSize: size, lineHeight: Math.round(size * ((base.lineHeight ?? 1.4 * (base.fontSize ?? 16)) / (base.fontSize ?? 16))) } : null
  return (
    <Text
      {...rest}
      style={[
        base,
        sized,
        bn && { fontFamily: fonts.bengaliStrong, letterSpacing: 0, lineHeight: Math.round((size ?? base.fontSize ?? 16) * 1.5) },
        color ? { color } : null,
        style,
      ]}
    >
      {content}
    </Text>
  )
}

/* inline emphasis inside a <T>: a coloured run, e.g. My<Em>Kolkata</Em> */
export function Em({ color = colors.crimson, children }: { color?: string; children: ReactNode }) {
  return <T style={{ color }}>{children}</T>
}

/* true if a node tree is plain text (useful for buttons that take string or node labels) */
export const isText = (node: ReactNode) => typeof node === 'string' || typeof node === 'number' || (isValidElement(node) && node.type === T)
