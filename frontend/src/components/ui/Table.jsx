import React from 'react';

export function TableShell({ children, className = '' }) {
  return <div className={`table-shell rounded-lg border border-line bg-white ${className}`}>{children}</div>;
}

export function Table({ children, className = '' }) {
  return <table className={`table ${className}`}>{children}</table>;
}

export function Th({ children, className = '', ...props }) {
  return <th className={`th ${className}`} {...props}>{children}</th>;
}

export function Td({ children, className = '', ...props }) {
  return <td className={`td ${className}`} {...props}>{children}</td>;
}

export function Tr({ children, className = '', ...props }) {
  return <tr className={`tr-hover ${className}`} {...props}>{children}</tr>;
}

export function TableEmpty({ colSpan, message = 'No records found.' }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-stone">
        {message}
      </td>
    </tr>
  );
}
