import { useState } from "react";
import { Activity, ArrowUpRight, Bike, Bell, CalendarDays, CheckCircle2, ChevronDown, ClipboardCheck, Contact, ExternalLink, FolderOpen, Gauge, LayoutDashboard, ListTodo, LockKeyhole, Mail, Menu, Search, Settings, ShieldCheck, StickyNote, Users, Wallet, X } from "lucide-react";

type Section = "dashboard" | "members" | "licenses" | "tasks" | "notes" | "events" | "documents" | "connections";
const nav: {id:Section;label:string;icon:typeof LayoutDashboard}[] = [
  {id:"dashboard",label:"Vue d'ensemble",icon:LayoutDashboard},
  {id:"members",label:"Licenciés",icon:Users},
  {id:"licenses",label:"Suivi des licences",icon:ClipboardCheck},
  {id:"tasks",label:"Relances & tâches",icon:ListTodo},
  {id:"notes",label:"Notes",icon:StickyNote},
  {id:"events",label:"Événements",icon:CalendarDays},
  {id:"documents",label:"Documents",icon:FolderOpen},
  {id:"connections",label:"Connexions",icon:Activity},
];
const quickLinks = [
  {label:"HelloAsso",detail:"Inscriptions et paiements",icon:Wallet,href:"https://www.helloasso.com/"},
  {label:"Gmail du club",detail:"Messagerie associative",icon:Mail,href:"https://mail.google.com/"},
  {label:"Google Contacts",detail:"Carnet d'adresses et groupes",icon:Contact,href:"https://contacts.google.com/"},
  {label:"Google Drive",detail:"Documents et archives",icon:FolderOpen,href:"https://drive.google.com/"},
];
const moduleInfo: Record<Exclude<Section,"dashboard">,{title:string;intro:string;icon:typeof Users;items:string[]}> = {
  members:{title:"Gestion des licenciés",intro:"Une fiche unique par adhérent, avec son historique et ses informations utiles.",icon:Users,items:["Coordonnées et historique des saisons","Type de licence et choix d'assurance","Lien vers les documents conservés dans Drive","Détection des doublons avant création de contact"]},
  licenses:{title:"Suivi des licences",intro:"Suivre chaque dossier de l'adhésion jusqu'à la validation fédérale.",icon:ClipboardCheck,items:["Nouveau dossier ou renouvellement","Paiement et documents à vérifier","Saisie sur l'espace FFVélo","Date de validation et historique des actions"]},
  tasks:{title:"Relances et tâches",intro:"Regrouper les actions à effectuer et préparer les relances.",icon:ListTodo,items:["Dossiers incomplets","Paiements à vérifier","Renouvellements à anticiper","Échéances et rappels personnels"]},
  notes:{title:"Notes du président",intro:"Un carnet de bord privé pour les idées, décisions et points à ne pas oublier.",icon:StickyNote,items:["Notes rapides","Tâches avec échéance","Suivi des décisions du bureau","Rappels liés aux événements"]},
  events:{title:"Événements du club",intro:"Préparer les événements et suivre leur organisation depuis le même espace.",icon:CalendarDays,items:["Tinch'Bike et Point Café","Journée club et sorties","Bénévoles et responsabilités","Inscriptions et bilan après événement"]},
  documents:{title:"Documents",intro:"Retrouver les dossiers du club sans multiplier les copies.",icon:FolderOpen,items:["Documents administratifs du club","Dossiers individuels par saison","Liens Drive plutôt que duplication des fichiers","Contrôle des pièces reçues et manquantes"]},
  connections:{title:"Connexions",intro:"Suivre les services reliés à l'application et l'état de leur configuration.",icon:Activity,items:["HelloAsso – API à configurer","Google – Gmail, Contacts et Drive à autoriser","FFVélo – lien direct vers le portail à confirmer","Historique des synchronisations et erreurs"]},
};
export default function App(){
  const [active,setActive]=useState<Section>("dashboard");
  const [mobileOpen,setMobileOpen]=useState(false);
  const [search,setSearch]=useState("");
  const choose=(s:Section)=>{setActive(s);setMobileOpen(false);};
  return <div className="app-shell">
    {mobileOpen&&<button className="mobile-scrim" aria-label="Fermer le menu" onClick={()=>setMobileOpen(false)}/>}
    <aside className={"sidebar "+(mobileOpen?"sidebar-open":"")}>
      <div className="brand"><div className="brand-mark"><Bike size={23}/></div><div><strong>TINCH'CYLO</strong><span>ESPACE ADMINISTRATION</span></div><button className="icon-button mobile-close" onClick={()=>setMobileOpen(false)} aria-label="Fermer"><X size={19}/></button></div>
      <div className="club-chip"><span className="status-dot"/> Espace président <ChevronDown size={14}/></div>
      <div className="nav-caption">GESTION DU CLUB</div>
      <nav className="main-nav">{nav.map(n=>{const I=n.icon;return <button key={n.id} className={"nav-item "+(active===n.id?"active":"")} onClick={()=>choose(n.id)}><I size={18}/><span>{n.label}</span></button>;})}</nav>
      <div className="sidebar-bottom"><div className="security-note"><ShieldCheck size={17}/><span>Accès privé<br/><small>Réservé au président</small></span></div><button className="nav-item" onClick={()=>choose("connections")}><Settings size={18}/><span>Paramètres & connexions</span></button><div className="version">TINCH'CYLO 4.0 <span>•</span> Prototype</div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button menu-toggle" onClick={()=>setMobileOpen(true)} aria-label="Ouvrir le menu"><Menu size={21}/></button><div className="breadcrumb">Tinchebray Cyclo <span>/</span> {nav.find(n=>n.id===active)?.label}</div></div>
        <div className="topbar-actions"><label className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher..." aria-label="Rechercher"/></label><button className="icon-button notification-button" aria-label="Notifications"><Bell size={19}/><i/></button><div className="profile"><div className="avatar">TC</div><div><strong>Président</strong><span>Administrateur</span></div></div></div>
      </header>
      <div className="content">
        <div className="prototype-banner"><LockKeyhole size={16}/><span><strong>Prototype de travail</strong> — aucune donnée réelle n'est connectée. L'accès sécurisé sera activé avant toute mise en service.</span></div>
        {active==="dashboard"?<Dashboard onNavigate={choose}/>:<ModulePage section={active}/>}
        <footer className="footer"><span>Tinchebray Cyclo 4.0</span><span>Application privée · Version de développement</span></footer>
      </div>
    </main>
  </div>;
}
function Dashboard({onNavigate}:{onNavigate:(s:Section)=>void}){
  const cards=[{label:"Licenciés actifs",detail:"Données à connecter",icon:Users,tone:"green"},{label:"Dossiers à traiter",detail:"Documents et validations",icon:ClipboardCheck,tone:"gold"},{label:"Relances à faire",detail:"Paiements et renouvellements",icon:Bell,tone:"orange"},{label:"Inscriptions HelloAsso",detail:"Synchronisation à configurer",icon:Wallet,tone:"blue"}];
  return <>
    <div className="page-heading"><div><div className="eyebrow">ESPACE DE PILOTAGE</div><h1>Vue d'ensemble</h1><p>Le suivi administratif du club, au même endroit.</p></div><div className="heading-date"><CalendarDays size={16}/> Saison 2027</div></div>
    <section className="stats-grid">{cards.map(c=>{const I=c.icon;return <article className="stat-card" key={c.label}><div className={"stat-icon "+c.tone}><I size={19}/></div><div className="stat-label">{c.label}</div><div className="stat-value">—</div><div className="stat-detail">{c.detail}</div></article>;})}</section>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-heading"><div><h2>À faire</h2><p>Les actions qui demanderont ton attention</p></div><button className="text-button" onClick={()=>onNavigate("tasks")}>Voir les tâches <ArrowUpRight size={15}/></button></div><div className="empty-state"><div className="empty-icon"><CheckCircle2 size={22}/></div><strong>Le suivi sera bientôt disponible</strong><span>Les dossiers en attente et les relances apparaîtront ici après connexion de la base.</span></div></section>
      <section className="panel"><div className="panel-heading"><div><h2>Notes rapides</h2><p>Ton carnet de bord</p></div><button className="icon-button small" onClick={()=>onNavigate("notes")} aria-label="Ouvrir les notes"><ArrowUpRight size={17}/></button></div><div className="note-placeholder"><StickyNote size={19}/><span>Les notes et rappels personnels seront centralisés ici.</span></div><button className="secondary-button full-button" onClick={()=>onNavigate("notes")}>Accéder à mes notes</button></section>
    </div>
    <section className="panel shortcuts-panel"><div className="panel-heading"><div><h2>Accès rapides</h2><p>Les outils utilisés au quotidien</p></div></div><div className="shortcuts-grid">
      {quickLinks.map(l=>{const I=l.icon;return <a className="shortcut" href={l.href} target="_blank" rel="noreferrer" key={l.label}><div className="shortcut-icon"><I size={19}/></div><div><strong>{l.label}</strong><span>{l.detail}</span></div><ExternalLink size={15} className="shortcut-external"/></a>;})}
      <button className="shortcut disabled-shortcut" onClick={()=>onNavigate("connections")}><div className="shortcut-icon"><Bike size={19}/></div><div><strong>Espace FFVélo</strong><span>Lien et accès à confirmer</span></div><ArrowUpRight size={15} className="shortcut-external"/></button>
    </div></section>
    <section className="integration-strip"><div className="integration-icon"><Gauge size={19}/></div><div><strong>État des connexions</strong><span>Backend à créer · Google à autoriser · HelloAsso à configurer</span></div><button className="text-button" onClick={()=>onNavigate("connections")}>Configurer <ArrowUpRight size={15}/></button></section>
  </>;
}
function ModulePage({section}:{section:Exclude<Section,"dashboard">}){
  const info=moduleInfo[section];const I=info.icon;
  return <div className="module-page"><div className="page-heading"><div><div className="eyebrow">MODULE</div><h1>{info.title}</h1><p>{info.intro}</p></div><div className="module-heading-icon"><I size={24}/></div></div>
    <section className="panel module-panel"><div className="module-coming"><div className="coming-icon"><I size={25}/></div><div><strong>Module prévu dans la première version</strong><span>La structure est définie. Les fonctions seront développées et connectées progressivement.</span></div></div><div className="feature-list">{info.items.map((item,i)=><div className="feature-row" key={item}><span>{String(i+1).padStart(2,"0")}</span><p>{item}</p><CheckCircle2 size={17}/></div>)}</div></section>
    <div className="info-callout"><LockKeyhole size={18}/><p>Les données réelles ne seront importées qu'après la mise en place de l'authentification, des droits d'accès et des sauvegardes.</p></div>
  </div>;
}
