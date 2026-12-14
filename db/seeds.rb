# Idempotent demo data: safe to run more than once.
User.find_or_create_by!(email: "ada@example.test") { |u| u.name = "Ada Lovelace" }
User.find_or_create_by!(email: "grace@example.test") { |u| u.name = "Grace Hopper" }

seeds = [
  { name: "Margaret Hamilton", email: "margaret@example.test", phone: "+1 555 0101", kind: "person", vip: true,
    notes: "Led the Apollo guidance software team.",
    addresses: [{ label: "work", street: "1 Apollo Way", city: "Cambridge", postcode: "02139" }] },
  { name: "Katherine Johnson", email: "katherine@example.test", phone: "+1 555 0102", kind: "person", vip: false,
    notes: "Orbital mechanics. Prefers email.",
    addresses: [{ label: "home", street: "22 Orbit Road", city: "Hampton", postcode: "23669" },
                { label: "other", street: "9 Launch Pad", city: "Houston", postcode: "77058" }] },
  { name: "Analytical Engines Ltd", email: "hello@engines.example.test", phone: "+44 20 5550 0103", kind: "company",
    company: "Analytical Engines Ltd", vip: true, notes: "Hardware supplier.",
    addresses: [{ label: "work", street: "5 Difference Street", city: "London", postcode: "EC1A 1BB" }] },
  { name: "Tim Berners-Lee", email: "tim@example.test", phone: "", kind: "person", vip: false,
    notes: "", addresses: [] }
]

seeds.each do |attrs|
  addresses = attrs.delete(:addresses)
  contact = Contact.find_or_initialize_by(email: attrs[:email])
  next if contact.persisted?

  contact.assign_attributes(attrs)
  contact.save!
  addresses.each { |a| contact.addresses.create!(a) }
end
Sheet.default
