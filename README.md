# Exiled Exchange 2 PT (versão não oficial)

Versão modificada do [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2), de Kvan7, para quem joga Path of Exile 2 em português.

**Modificação:** LoveDeath, com código escrito com ajuda de IA (Claude).

> Este fork não é oficial e não tem ligação com o Kvan7 nem com a Grinding Gear Games. Não relate problemas desta versão ao projeto original.

## O que muda

- Lê itens copiados do jogo em português ou inglês, seja qual for o idioma do app.
- Mostra o resultado no idioma escolhido no app.
- Reconhece atributos em português escritos com sinal, como "+20% de vida de monstro" nas Pedras-guia.
- Corrige quatro itens únicos que davam erro em português.
- Completa a tradução da janela de preço, com os termos usados no jogo.

## Tela em português com pesquisa em inglês

Nas configurações gerais, escolha:

1. Idioma: Português (Brasil)
2. Site de trade preferido: `www.pathofexile.com`

## Atenção: sempre valide os valores

O preço mostrado é uma estimativa, feita a partir dos anúncios do site de trade. Antes de comprar ou vender:

- Confira se o app reconheceu a base e os atributos certos do item.
- Compare com os anúncios no próprio site de trade. Preço anunciado não é preço vendido, e há anúncios falsos para manipular o mercado.
- Desconfie de resultados com poucos anúncios.
- Marque e desmarque atributos: as caixinhas marcadas são um palpite do app.

## Como montar o programa

Com o [Node.js](https://nodejs.org) 24 instalado:

```shell
cd renderer
npm ci
npm run build

cd ../main
npm ci
npm run build
npm run package
```

O programa fica em `main/dist`.

## Limitações

- Cerca de 11 bases têm o mesmo nome em português ("Luvas Sombrias", por exemplo). Nelas o app pode escolher a base errada.
- O nome do afixo continua no idioma do item.

## Créditos e licença

- [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2), de Kvan7 e colaboradores
- [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade), de Alexander Drozdov (SnosMe)

Distribuído sob a [licença MIT](./LICENSE), a mesma do projeto original.

---

O texto abaixo é o README do projeto original.

# ![Perfect Jewelers Orb](./renderer/public/images/jeweler.png) Exiled Exchange 2

[![GitHub Downloads (specific asset, latest release)](https://img.shields.io/github/downloads/kvan7/exiled-exchange-2/latest/Exiled-Exchange-2-Setup-1.0.104.exe?style=plastic&link=https%3A%2F%2Ftooomm.github.io%2Fgithub-release-stats%2F%3Fusername%3Dkvan7%26repository%3DExiled-Exchange-2)](https://tooomm.github.io/github-release-stats/?username=kvan7&repository=Exiled-Exchange-2)
[![GitHub Tag](https://img.shields.io/github/v/tag/kvan7/exiled-exchange-2?style=plastic&label=latest%20version)](https://github.com/Kvan7/Exiled-Exchange-2/releases/latest)
[![GitHub commits since latest release (branch)](https://img.shields.io/github/commits-since/kvan7/exiled-exchange-2/latest/dev?style=plastic)](https://github.com/Kvan7/Exiled-Exchange-2/commits/dev/)
[![Translation status](https://translate.codeberg.org/widget/exiled-exchange-2/svg-badge.svg)](https://translate.codeberg.org/engage/exiled-exchange-2/)

Path of Exile 2 overlay program for price checking items, among many other loved features.

Fork of [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade).

The ONLY official download sites are <https://kvan7.github.io/Exiled-Exchange-2/download> or <https://github.com/Kvan7/Exiled-Exchange-2/releases>, any other locations are not official and may be malicious.

## Moving from POE1/Awakened PoE Trade

1. Download latest release from [releases](https://github.com/Kvan7/exiled-exchange-2/releases)
2. Run installer
3. Run Exiled Exchange 2
4. Launch PoE2 to generate correct files
5. Quit PoE2 and EE2 after seeing the banner popup that EE2 loaded
6. Copy `apt-data` from `%APPDATA%\awakened-poe-trade` to `%APPDATA%\exiled-exchange-2` to copy your previous settings
  - Resulting directory structure should look like this:
  - `%APPDATA%\exiled-exchange-2\apt-data\`
    - `config.json`
7. Edit `config.json` and change the value of "windowTitle": "Path of Exile" to instead be "Path of Exile 2", otherwise it will open only for poe1
8. Start Exiled Exchange 2 and PoE2

## FAQ

<https://kvan7.github.io/Exiled-Exchange-2/faq>

## Tool showcase

| Gem                                                | Rare                                                 | Unique                                                   | Currency                                                     |
| -------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| ![Gem Check](./docs/reference-images/GemCheck.png) | ![Rare Check](./docs/reference-images/RareCheck.png) | ![Unique Check](./docs/reference-images/UniqueCheck.png) | ![Currency Check](./docs/reference-images/CurrencyCheck.png) |

### Development

See [DEVELOPING.md](./DEVELOPING.md)

### Acknowledgments

- [awakened-poe-trade](https://github.com/SnosMe/awakened-poe-trade)
- [libuiohook](https://github.com/kwhat/libuiohook)
- [RePoE](https://github.com/brather1ng/RePoE)
- [poeprices.info](https://www.poeprices.info/)
- [poe.ninja](https://poe.ninja/)

![graph](https://i.imgur.com/MATqhv7.png)
