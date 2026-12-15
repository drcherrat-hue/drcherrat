import './globals.css';import type {Metadata} from 'next';
export const metadata:Metadata={title:'Cabinet Dentaire Dr CHERRATE El Mehdi | Fès',description:'Soins dentaires, prothèses, implantologie et esthétique dentaire à Fès, Maroc.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr"><body>{children}</body></html>}
