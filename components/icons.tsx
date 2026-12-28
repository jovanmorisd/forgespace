import type { SVGProps } from "react";

// Every small picture of the app, drawn on a 24 × 24 grid. They take the colour of the text around them.
const shapes = {
  projects: <path d="M3 7.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9.5a2 2 0 0 0-2-2h-6.5L10 4.6A2 2 0 0 0 8.6 4H5a2 2 0 0 0-2 2z" />,
  chat: <path d="M12 4c5 0 9 3.3 9 7.5S17 19 12 19c-1 0-2-.1-2.9-.4L4.5 21l1-4C4 15.6 3 13.7 3 11.5 3 7.3 7 4 12 4z" />,
  keys: <path fillRule="evenodd" d="M15 3a6 6 0 1 1-1.9 11.7L11 17H8.5v2.5H6V21H3v-3.5l6.3-6.6A6 6 0 0 1 15 3zm1.5 3.2a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z" />,
  usage: <path d="M4 13h3.5v7H4zM10.25 4h3.5v16h-3.5zM16.5 9H20v11h-3.5z" />,
  more: <path fill="currentColor" d="M5.5 11.9v.2M12 11.9v.2M18.5 11.9v.2" strokeWidth="3" />,
  add: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  delete: <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />,
  test: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  again: <path d="M20 11.5A8 8 0 1 0 17.7 17.6M20 5v6.5h-6.5" />,
  person: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.5 3.8-5.5 7.5-5.5s6.7 2 7.5 5.5" />,
  picture: <path d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3.5 17l5-5 4 4 3-3 5 5M15.5 8.4v.2" />,
  signOut: <path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h11M17.5 8.5 21 12l-3.5 3.5" />,
};

export function Icon({ name, ...props }: { name: keyof typeof shapes } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {shapes[name]}
    </svg>
  );
}
