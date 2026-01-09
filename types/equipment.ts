export interface Equipment {
  id: string
  vrsta: string | null // Vrsta (Type)
  sifra: string | null // Šifra (Code)
  naziv_modela: string | null // Naziv modela (Model name)
  ime_racunala: string | null // Ime računala (Computer name)
  korisnik: string | null // Korisnik (User)
  mjesto: string | null // Mjesto (Location/Place)
  soba: string | null // Soba (Room)
  lokacija: string | null // Lokacija (Location)
  nula: string | null // 0 (placeholder field)
  datum: string | null // Datum (Date)
  ip_adresa: string | null // IP adresa (IP address)
  vnc: string | null // VNC
  biljeske: string | null // Bilješke (Notes)
  narudzba: string | null // Narudžba (Order)
  created_at: string
  updated_at: string
}

export type EquipmentInput = Omit<Equipment, 'id' | 'created_at' | 'updated_at'>

