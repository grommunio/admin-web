// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { RefObject, useContext } from "react";
import { Editor } from '@tinymce/tinymce-react';
import { useTranslation } from 'react-i18next';
import ColorModeContext from "../../ColorContext";
import { Editor as EditorType } from 'tinymce';
import DOMPurify, { type Config } from 'dompurify';

// Keep link targets and leading <style> blocks
const purifyConfig: Config = { ADD_ATTR: ['target'], FORCE_BODY: true };
export const sanitizeHtml = (html: string): string => DOMPurify.sanitize(html, purifyConfig);

type OofEditorProps = {
  initialValue: string;
  disabled?: boolean;
  editorRef: RefObject<EditorType | null>;
}

function OofEditor({ editorRef, initialValue, disabled }: OofEditorProps) {
  const { i18n } = useTranslation();
  const context = useContext(ColorModeContext);
  const darkMode = context.mode === "dark";
  // TinyMCE ships de-DE and en-US, not gsw-CH or rm-CH.
  const editorLanguage = i18n.language === "gsw-CH" ? "de-DE"
    : i18n.language === "rm-CH" ? "en-US"
    : i18n.language;

  if(!editorRef) return null;

  return (
    <Editor
      tinymceScriptSrc={import.meta.env.BASE_URL + 'tinymce/tinymce.min.js'}
      licenseKey="gpl"
      onInit={(evt, editor) => editorRef.current = editor}
      initialValue={initialValue || ""}
      disabled={disabled}
      init={{
        // valid_elements allows any attribute, sanitize all content entering the editor
        setup: (editor: EditorType) => {
          editor.on('BeforeSetContent', e => { e.content = sanitizeHtml(e.content); });
          editor.on('PastePreProcess', e => { e.content = sanitizeHtml(e.content); });
        },
        plugins: "autolink directionality image link emoticons media charmap anchor lists advlist quickbars searchreplace visualchars table",
        language: editorLanguage,
        delta_height: 1,
        quickbars_insert_toolbar: false,
        link_assume_external_targets: true,
        toolbar: "undo redo | fontfamily fontsizeinput bold italic underline strikethrough | backcolor forecolor removeformat | bullist numlist outdent indent align lineheight | ltr rtl | subscript superscript | link anchor image media table | charmap emoticons | searchreplace",
        quickbars_selection_toolbar: "fontsizeinput | bold italic underline strikethrough | backcolor forecolor removeformat | quicklink blockquote quickimage quicktable",
        toolbar_mode: "sliding",
        paste_data_images: true,
        automatic_uploads: false,
        remove_trailing_brs: false,
        font_size_input_default_unit: "pt",
        browser_spellcheck: true,
        valid_elements: '*[*]',
        extended_valid_elements: 'p[class|style],span[class|style],a[href|style],*[*]',
        valid_children: '+body[p],+p[span|a|b|strong|i|em|u|#text]',
        paste_as_text: false,
        width: "100%",
        menubar: false,
        contextmenu: false,
        statusbar: false,
        skin: darkMode  ? "oxide-dark" : "oxide",
        content_css: darkMode ? "dark" : "default",
        branding: false,
        relative_urls: false,
        remove_script_host: false,
        content_style: "body{ " + "word-wrap: break-word; margin: 1rem !important;" + "}",
      }}
    />
  );
}


export default OofEditor;
