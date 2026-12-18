// Scryfall's terms ask for credit without implying endorsement, and Wizards of the Coast's
// Fan Content Policy asks fan projects to carry the second sentence word for word.
export default function Footer() {
  return (
    <footer className="footer">
      <p>
        Card data and images from <a href="https://scryfall.com">Scryfall</a>, not produced by or
        endorsed by Scryfall. The Grimoire is unofficial Fan Content permitted under the{' '}
        <a href="https://company.wizards.com/en/legal/fancontentpolicy">Fan Content Policy</a>. Not
        approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the
        Coast. ©Wizards of the Coast LLC.
      </p>
    </footer>
  )
}
