"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, MessageCircle } from "lucide-react";
import { products } from "@/lib/catalog";

const schema = z.object({
  type: z.string().min(2, "Choose an inquiry type."),
  category: z.string().optional(),
  product: z.string().optional(),
  name: z.string().min(2, "Enter your name."),
  company: z.string().optional(),
  email: z.email("Enter a valid email."),
  phone: z.string().optional(),
  estimatedQuantity: z.string().optional(),
  message: z.string().min(10, "Please add a little more detail."),
  privacyConsent: z.boolean().refine((value) => value, "Please accept the privacy policy."),
});

type FormData = z.input<typeof schema>;

function FullTitleSelect({
  value,
  placeholder,
  options,
  labelledBy,
  onChange,
}: {
  value?: string;
  placeholder: string;
  options: { value: string; label: string }[];
  labelledBy: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  return (
    <div className="contact-title-select" ref={container}>
      <button
        type="button"
        className="contact-title-select-trigger"
        aria-labelledby={labelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
      >
        <span>{selected?.label || placeholder}</span>
        <ChevronDown size={16} aria-hidden="true"/>
      </button>
      {open && <div className="contact-title-select-options" id={id} role="listbox" aria-labelledby={labelledBy}>
        {options.map((option) => <button
          type="button"
          role="option"
          aria-selected={option.value === value}
          key={option.value}
          onClick={() => { onChange(option.value); setOpen(false); }}
        >{option.label}</button>)}
      </div>}
    </div>
  );
}

const categoryTitles:Record<string,string>={
  "Factory Cases":"Kirkland Signature Minoxidil Solution/Liquid – Factory Cases. Exp: 2028/MAY",
  "Foam Factory Skids":"Kirkland Signature Minoxidil Foam – Factory Skids. Exp:2027/ Nov",
  "Bulk Pallets":"Kirkland Signature Minoxidil Solution/Liquid. Bulk Pallets. Exp: 2028/MAY",
};

function getInquiryProductTitle(item:typeof products[number]){
  if(item.lot==="Lot H")return "Kirkland Signature Minoxidil 5% Foam – 1 Factory Skid. 10 Blue Boxes/60 Month Supply";
  if(item.lot==="Lot 2H")return "Kirkland Signature Minoxidil 5% Foam – 2 Factory Skids. 20 Blue Boxes / 120-Month Supply";
  if(item.category==="Factory Cases")return `Kirkland Signature Minoxidil 5% Liquid – ${item.quantity}`;
  if(item.category==="Bulk Pallets"){
    const palletCount=Number(item.quantity.match(/\d+/)?.[0]||1);
    return `${palletCount} ${palletCount===1?"Pallet":"Pallets"} of Kirkland Signature Minoxidil 5% Solution`;
  }
  return item.title;
}

export function InquiryForm({
  product = "",
  cart = "",
  user,
  whatsappNumber,
  whatsappMessage,
}: {
  product?: string;
  cart?: string;
  user: { name: string | null; email: string };
  whatsappNumber: string;
  whatsappMessage: string;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "General wholesale question",
      product: product || cart,
      message: cart ? `Please quote the following: ${cart}` : "",
      name: user.name || "",
      email: user.email,
      privacyConsent: false,
    },
  });

  const selectedCategory = watch("category");
  const selectedProduct = watch("product");
  const estimatedQuantity = watch("estimatedQuantity");
  const hasCustomProduct = Boolean(selectedProduct && !products.some((item) => `${item.lot} – ${getInquiryProductTitle(item)}` === selectedProduct));
  const whatsappDigits = whatsappNumber.replace(/\D/g, "");
  const whatsappDisplay = whatsappDigits.startsWith("254") && whatsappDigits.length === 12
    ? `+254 ${whatsappDigits.slice(3, 6)} ${whatsappDigits.slice(6, 9)} ${whatsappDigits.slice(9)}`
    : whatsappNumber;
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappMessage)}`;
  const categoryOptions = Object.entries(categoryTitles).map(([value,label])=>({value,label}));
  const productOptions = products.map((item)=>({value:`${item.lot} – ${getInquiryProductTitle(item)}`,label:`${item.lot} – ${getInquiryProductTitle(item)}`}));
  if(hasCustomProduct&&selectedProduct)productOptions.unshift({value:selectedProduct,label:selectedProduct});

  async function submit(data: FormData) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to send inquiry.");
      setNotice(result.message || "Thank you. Your inquiry was received.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to send inquiry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-inquiry-layout" onSubmit={handleSubmit(submit)}>
      <div className="contact-form-card">
        <div className="form-heading">
          <span className="eyebrow">INQUIRY FORM</span>
          <h2>Request wholesale information</h2>
          <p>Fields marked with * are required.</p>
        </div>
        <div className="form-grid">
          <label className="span-two">How can we help? *<select {...register("type")}><option>General wholesale question</option><option>Product-specific inquiry</option><option>Availability and wholesale pricing</option><option>Shipping and freight support</option><option>Order support</option></select>{errors.type && <small>{errors.type.message}</small>}</label>
          <div className="contact-select-field">
            <span id="inquiry-category-label">Product category</span>
            <input type="hidden" {...register("category")}/>
            <FullTitleSelect value={selectedCategory} placeholder="Choose a category" options={categoryOptions} labelledBy="inquiry-category-label" onChange={(value)=>{setValue("category",value,{shouldDirty:true,shouldValidate:true});const current=products.find((item)=>`${item.lot} – ${getInquiryProductTitle(item)}`===selectedProduct);if(current&&current.category!==value)setValue("product","");}}/>
          </div>
          <div className="contact-select-field">
            <span id="inquiry-product-label">Product or lot</span>
            <input type="hidden" {...register("product")}/>
            <FullTitleSelect value={selectedProduct} placeholder="Choose a product" options={productOptions} labelledBy="inquiry-product-label" onChange={(value)=>{setValue("product",value,{shouldDirty:true,shouldValidate:true});const selected=products.find((item)=>`${item.lot} – ${getInquiryProductTitle(item)}`===value);if(selected)setValue("category",selected.category,{shouldDirty:true,shouldValidate:true});}}/>
          </div>
          <label>Your name *<input {...register("name")}/>{errors.name && <small>{errors.name.message}</small>}</label>
          <label>Company<input {...register("company")}/></label>
          <label>Email *<input type="email" readOnly {...register("email")}/><small>Using the email on your customer account.</small>{errors.email && <small>{errors.email.message}</small>}</label>
          <label>Phone<input {...register("phone")}/></label>
          <label className="span-two">Estimated quantity<input {...register("estimatedQuantity")} placeholder="e.g. 2 cases or 1 pallet"/></label>
          <label className="span-two">Message *<textarea rows={5} {...register("message")} placeholder="Tell us what you need"/>{errors.message && <small>{errors.message.message}</small>}</label>
        </div>
        <label className="consent"><input type="checkbox" {...register("privacyConsent")}/> <span>I agree that my information may be used to respond to this inquiry. <a href="/privacy-policy">Privacy Policy</a></span></label>
        {errors.privacyConsent && <small className="form-error">{errors.privacyConsent.message}</small>}
        <button className="button button-primary" disabled={busy}>{busy ? "Sending…" : "Send Wholesale Inquiry"}</button>
        {notice && <div className="form-notice" role="status">{notice}</div>}
      </div>

      <aside className="contact-side-column">
        <section className="contact-selection-card">
          <span className="eyebrow">YOUR SELECTION</span>
          <h2>{selectedProduct || categoryTitles[selectedCategory||""] || "Choose a product or category"}</h2>
          <p>{selectedProduct||selectedCategory ? "Selected for this inquiry." : "Your selection will appear here and will be included with your inquiry."}</p>
          {(selectedCategory || selectedProduct || estimatedQuantity) && <div className="contact-selection-details">
            {selectedCategory && <div className="contact-selection-detail"><span>Category</span><strong>{categoryTitles[selectedCategory]||selectedCategory}</strong></div>}
            {estimatedQuantity && <div className="contact-selection-detail"><span>Estimated quantity</span><strong>{estimatedQuantity}</strong></div>}
          </div>}
          <div className="contact-whatsapp-card">
            <MessageCircle size={21}/>
            <h2>Prefer WhatsApp?</h2>
            <p>Contact our wholesale team directly during business hours.</p>
            <a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp {whatsappDisplay}</a>
          </div>
        </section>
      </aside>
    </form>
  );
}
