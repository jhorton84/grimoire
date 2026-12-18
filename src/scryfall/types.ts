// The parts of Scryfall's responses this app reads. Scryfall sends many more fields.

export interface ScryfallImageUris {
  small?: string
  normal?: string
  large?: string
}

export interface ScryfallFace {
  name?: string
  type_line?: string
  colors?: string[]
  oracle_text?: string
  image_uris?: ScryfallImageUris
}

export interface ScryfallCard {
  id: string
  name: string
  cmc?: number
  type_line?: string
  colors?: string[]
  /** The printing's set code, such as "m10". */
  set?: string
  oracle_text?: string
  image_uris?: ScryfallImageUris
  card_faces?: ScryfallFace[]
}

export interface ScryfallList {
  object: 'list'
  data: ScryfallCard[]
  has_more: boolean
  next_page?: string
  total_cards?: number
}

export interface ScryfallError {
  object: 'error'
  code: string
  status: number
  details: string
}
