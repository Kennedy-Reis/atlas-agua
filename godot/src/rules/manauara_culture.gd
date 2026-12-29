class_name ManauaraCulture
extends RefCounted
## Manauara speech and Amazonian culture, used with respect: every slang
## word is explained in context so children learn what it means.

const GLOSSARY: Dictionary[String, String] = {
	"égua": "surpresa ou admiração: “Égua, que barco bonito!”",
	"mano/mana": "amigo/amiga, irmão/irmã de coração",
	"garotão": "rapaz esperto e valente; aqui, elogio para quem navega bem",
	"tu sacou?": "tu entendeu? tu percebeu?",
	"pavulagem": "vaidade, exibição; quem tem pavulagem quer aparecer",
	"leso": "distraído, bobo; usado de brincadeira, sem ofender",
	"carapanã": "mosquito",
	"muquira": "pessoa pão-duro, que não divide",
	"de rocha": "de verdade, firme, confiável",
	"bubuia": "de bobeira, sem fazer nada; também boiando na água",
	"pitiú": "cheiro forte de peixe",
	"caboco": "caboclo: pessoa amazônica, do rio e da mata (dito com orgulho)",
	"cunhã": "menina, moça, em palavra de origem tupi",
	"curumim": "criança, em palavra de origem tupi",
	"igarapé": "riacho estreito da mata",
	"várzea": "terra baixa que o rio alaga na cheia",
	"defeso": "tempo em que pescar certa espécie é proibido para ela se reproduzir",
	"trapiche": "ponte de madeira sobre a água, para atracar e desembarcar",
	"rede": "cama de tecido suspensa; dormir e descansar balançando",
	"farinha": "farinha de mandioca, presença diária na mesa amazônica",
	"tucumã": "fruta amazônica de polpa alaranjada, famosa no café da manhã",
	"açaí": "fruta roxa amazônica, comida com farinha na região",
	"boi-bumbá": "festa amazônica de Parintins, com os bois Garantido e Caprichoso",
	"beiradão": "margem do rio onde mora o povo ribeirinho",
}

const RAIMUNDA_LINES: Array[String] = [
	"Égua, mano, que bom te ver! Chega mais, curumim, sem pavulagem: aqui na banca 7 todo mundo aprende.",
	"Tu sacou? Quem mede certo não fica leso no troco nem perde peixe no pitiú da feira.",
]
const GUARD_LINE: String = "E aí, garotão! Sou o guarda do porto. De rocha: quem lê a régua todo dia não fica de bubuia quando a cheia vem. Tu sacou?"
const IARA_LINE: String = "Oi, mana, oi, mano! Sou a Iara pescadora. Aqui o boto se observa de longe, sem tocar. No defeso, peixe pequeno volta para crescer — égua, isso é cuidar do rio de rocha."
const PIRATE_LINE: String = "Égua, garotão! Sem briga, mano: pirata do rio se vence na corrida e na conta. Se ficar leso, o carapanã te pega na bubuia!"
const CUSTOM_LINE: String = "Personaliza teu barco, garotão: cor, nome e bandeira. Sem pavulagem demais, mas com orgulho de caboco do beiradão!"
