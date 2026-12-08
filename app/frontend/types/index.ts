export type FlashData = {
  notice?: string
  alert?: string
}

export type SharedProps = {
  current_user: { id: number; name: string; email: string } | null
}

export type ContactAddress = {
  id?: number
  label: string | null
  street: string
  city: string
  postcode: string | null
  _destroy?: boolean
}

export type Contact = {
  id: number
  name: string
  email: string
  phone: string | null
  kind: 'person' | 'company'
  company: string | null
  vip: boolean
  notes: string | null
  avatar_url: string | null
  addresses: ContactAddress[]
  created_at: string
}
