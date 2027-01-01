# Public data attribution

This file lists the public sources used to train and evaluate the shipped inhaler detector. Images and videos stay outside the repository; only derived annotations, model weights, and metrics are included. All trademarks and inhaler photos belong to their owners and are used here for non-clinical computer-vision research and practice-aid evaluation.

## 5IPP tabletop inhaler dataset
- Source: 5IPP (5 Inhalers Privacy-Preserving dataset), Zocco et al., arXiv:2405.06821, MIT license.
- Repository: https://github.com/fedezocco/2MMUsMed
- Used images: 1,000 tabletop frames (734 train, 132 validation, 134 test). Only `basic` and `fluti` pMDI classes were mapped to `inhaler_body`; `Handi`, `Respi`, and `Zonda` were used as hard negatives (empty labels). 5IPP does not annotate canister parts.

## CDC inhaler-use videos (public domain)
| Video frames | Title | Author | License | Source page |
| --- | --- | --- | --- | --- |
| `cdc_cm_*.jpg` (boy: 65 unique canister-labeled frames — 54 train, 11 validation, including 28 added half-second frames; 5 skipped body-only) | Cómo usar un inhalador de dosis fija (inhalador de boca).webm | Centers for Disease Control and Prevention | Public domain | https://commons.wikimedia.org/wiki/File:C%C3%B3mo_usar_un_inhalador_de_dosis_fija_(inhalador_de_boca).webm |
| `cdc_ci_*.jpg` (girl: 21 test frames) | Cómo usar un inhalador de dosis fija (a aproximadamente una o dos pulgadas de la boca).webm | Centers for Disease Control and Prevention | Public domain | https://commons.wikimedia.org/wiki/File:C%C3%B3mo_usar_un_inhalador_de_dosis_fija_(a_aproximadamente_una_o_dos_pulgadas_de_la_boca).webm |

One 640x480 frame was extracted about every 0.93 s from the in-use portions. A second pass extracted 10 FPS frames from the boy video and added 28 frames at half-second midpoints between existing hand-labeled frames: 23 to train (each used with two copies, 46 images) and 5 to validation (one copy each). Body and canister boxes for the new frames start from linear interpolation of the two neighboring hand-labeled frames and were checked on zoomed grids; two canister boxes (`cdc_cm_t0294.jpg`, `cdc_cm_t0304.jpg`) were adjusted by hand, and four high-motion candidates were rejected. Boy-video frames are used for training and validation only; girl-video frames are held out for test only. The same child never appears in training and test. The 11 validation frames come from the same boy video and sit about 0.5-0.9 s from neighboring training frames, so validation is not video-independent; the held-out girl video is the independent test set. Visible canister/top-cap boxes were hand-labeled on the 640x480 frames by one labeler and checked on zoomed grids; the pixel boxes, new-frame records, and labeling rule are in `training/annotations/cdc_canister_boxes.json`. Frames where a hand hides the canister or motion blur makes it unclear stay body-only and are listed in `canister_ignore.txt` so the training loss masks `canister_top` for them. These are weak axis-aligned labels, not clinical ground truth. Body boxes came from curated public-data proposals that were checked by hand.

## Wikimedia Commons images

Curated positives: 38 images. Hard negatives (DPIs, soft-mist inhalers, packaging boxes, nebulizer mask, actuator-only part): 32 images. Canister boxes are hand-curated weak labels on 28 Commons photos where the canister is visible (13 train, 7 validation, 8 test), including the real-use test photo US Navy 091019-M-7747B-001 (`commons_086`). One train photo, `commons_066`, has two inhalers and two canister boxes. Image files were resized for training; attribution below follows the Commons metadata at download time (January 2026/2027 run).

| Commons idx | File title | Author / credit | License | Source page |
| --- | --- | --- | --- | --- |
| 1 | 2022070501 Asthma-Inhalator links 2022.jpg | VSchagow | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:2022070501_Asthma-Inhalator_links_2022.jpg |
| 2 | 2022070502 Asthma-Inhalator rechts 2022.jpg | VSchagow | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:2022070502_Asthma-Inhalator_rechts_2022.jpg |
| 6 | Adult Using an Asthma Inhaler (29251369035).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Adult_Using_an_Asthma_Inhaler_(29251369035).jpg |
| 8 | Albuterol sulfate inhaler (generic).jpg | SadInAShed | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Albuterol_sulfate_inhaler_(generic).jpg |
| 10 | Asthma Inhaler (28962959030).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_Inhaler_(28962959030).jpg |
| 11 | Asthma Inhaler (29142961342).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_Inhaler_(29142961342).jpg |
| 12 | Asthma Inhaler (29172634251).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_Inhaler_(29172634251).jpg |
| 13 | Asthma Inhaler (5950870440).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_Inhaler_(5950870440).jpg |
| 14 | Asthma Inhaler (Object) (5347629183).jpg | Jenn Durfey from Buffalo, NY, USA | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_Inhaler_(Object)_(5347629183).jpg |
| 15 | Asthma Medication Inhaler.JPG | ParentingPatch | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Asthma_Medication_Inhaler.JPG |
| 16 | Asthma inhaler (43338546965).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_inhaler_(43338546965).jpg |
| 17 | Asthma inhaler (44244172811).jpg | NIAID | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Asthma_inhaler_(44244172811).jpg |
| 18 | Asthma inhaler use.PNG | United States National Institute of Health: Heart, Llung and Blood Institute | Public domain | https://commons.wikimedia.org/wiki/File:Asthma_inhaler_use.PNG |
| 20 | AsthmaInhaler.jpg | No machine-readable author provided. Mendel assumed (based on copyright claims). | Public domain | https://commons.wikimedia.org/wiki/File:AsthmaInhaler.jpg |
| 26 | Cipla inhaler.jpg | Kristoferb (talk) | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Cipla_inhaler.jpg |
| 27 | Dead puffer.jpg | WayneRay | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Dead_puffer.jpg |
| 39 | Fluticasone.JPG | James Heilman, MD | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Fluticasone.JPG |
| 40 | Fluticasonejf.JPG | Ramon FVelasquez | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Fluticasonejf.JPG |
| 45 | Inhalateur pour l'asthme isolé sur fond blanc (1) 01.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_01.jpg |
| 46 | Inhalateur pour l'asthme isolé sur fond blanc (1) 02.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_02.jpg |
| 47 | Inhalateur pour l'asthme isolé sur fond blanc (1) 03.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_03.jpg |
| 51 | Inhalateur pour l'asthme isolé sur fond blanc (1) 07.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_07.jpg |
| 56 | Inhaler (53105959751).jpg | agirlnamednee | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Inhaler_(53105959751).jpg |
| 57 | Inhaler for asthma.jpg | Fatimah Bello | CC0 | https://commons.wikimedia.org/wiki/File:Inhaler_for_asthma.jpg |
| 58 | Inhaler.jpg | Magnus Manske | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Inhaler.jpg |
| 59 | Inhaler1.jpg | ben dalton | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Inhaler1.jpg |
| 60 | Inhaler2.jpg | Raul654 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Inhaler2.jpg |
| 62 | Inhaleranwendung.jpg | Gerresheimer AG | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhaleranwendung.jpg |
| 63 | Innovair.JPG | POSEIDON69 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Innovair.JPG |
| 64 | Klenil.JPG | Chiesi; photo - Армонд | Public domain | https://commons.wikimedia.org/wiki/File:Klenil.JPG |
| 66 | Metered dose.JPG | Johnscotaus | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Metered_dose.JPG |
| 77 | Seretide.jpg | Unknown | Public domain | https://commons.wikimedia.org/wiki/File:Seretide.jpg |
| 80 | Slovak Trimbow inhaler and packaging on a transparent background.png | AufbauPrinciple | CC0 | https://commons.wikimedia.org/wiki/File:Slovak_Trimbow_inhaler_and_packaging_on_a_transparent_background.png |
| 86 | US Navy 091019-M-7747B-001 Lt. Brandon Van Noord, from Lansing, Mich., assigned to the 11th Marine Expeditionary Unit shows a girl how to use an inhaler.jpg | U.S. Marine Corps photo by Sgt Scott Biscuiti | Public domain | https://commons.wikimedia.org/wiki/File:US_Navy_091019-M-7747B-001_Lt._Brandon_Van_Noord,_from_Lansing,_Mich.,_assigned_to_the_11th_Marine_Expeditionary_Unit_shows_a_girl_how_to_use_an_inhaler.jpg |
| 87 | Ventolin CFC.JPG | Pokrajac | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Ventolin_CFC.JPG |
| 88 | Ventolin Inhaler N 100 ug inh.jpg | Tomino de WS | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Ventolin_Inhaler_N_100_ug_inh.jpg |
| 90 | Ventolin® HFA (Albuterol Sulfate) Inhaler.jpg | MisterNarwhal | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Ventolin%C2%AE_HFA_(Albuterol_Sulfate)_Inhaler.jpg |
| 91 | Астмасол нео.jpg | Schekinov Alexey Victorovich | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:%D0%90%D1%81%D1%82%D0%BC%D0%B0%D1%81%D0%BE%D0%BB_%D0%BD%D0%B5%D0%BE.jpg |
| 0 | "Spiriva HandiHaler"-brand dry powder inhaler (open).png | RonEJ at English Wikipedia | Public domain | https://commons.wikimedia.org/wiki/File:%22Spiriva_HandiHaler%22-brand_dry_powder_inhaler_(open).png |
| 4 | Administering inhaled medication.jpg | British Columbia Institute of Technology (BCIT). Download this book for free at http://ope | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Administering_inhaled_medication.jpg |
| 5 | Adoair.jpg | No machine-readable author provided. Miosesarma~commonswiki assumed (based on copyright cl | Public domain | https://commons.wikimedia.org/wiki/File:Adoair.jpg |
| 22 | Berotec in Chinese II.jpg | It's_gonna_be_awesome | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Berotec_in_Chinese_II.jpg |
| 23 | Berotec in Chinese.jpg | It's_gonna_be_awesome | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Berotec_in_Chinese.jpg |
| 24 | Berotec.jpg | It's_gonna_be_awesome | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Berotec.jpg |
| 25 | Budesonide and formoterol inhaler.jpg | Metrónomo | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Budesonide_and_formoterol_inhaler.jpg |
| 30 | Disassembled-Diskus.jpg | Jeff-the-riffer at English Wikipedia | Public domain | https://commons.wikimedia.org/wiki/File:Disassembled-Diskus.jpg |
| 33 | Dry powder inhalers.jpg | BrettMontgomery | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Dry_powder_inhalers.jpg |
| 34 | Easyhaler Budesonid & Buventol inhalers.jpg | Sadenäyttely | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Easyhaler_Budesonid_%26_Buventol_inhalers.jpg |
| 35 | Easyhaler Budesonid inhaler.jpg | Sadenäyttely | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Easyhaler_Budesonid_inhaler.jpg |
| 36 | Easyhaler Buventol inhaler.jpg | Sadenäyttely | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Easyhaler_Buventol_inhaler.jpg |
| 41 | Flutide.jpg | No machine-readable author provided. Miosesarma~commonswiki assumed (based on copyright cl | Public domain | https://commons.wikimedia.org/wiki/File:Flutide.jpg |
| 42 | Foradil.JPG | Novartis; photo - Армонд | Public domain | https://commons.wikimedia.org/wiki/File:Foradil.JPG |
| 43 | Giona Easyhaler 200 ug inh.jpg | Tomino de WS | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Giona_Easyhaler_200_ug_inh.jpg |
| 48 | Inhalateur pour l'asthme isolé sur fond blanc (1) 04.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_04.jpg |
| 49 | Inhalateur pour l'asthme isolé sur fond blanc (1) 05.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_05.jpg |
| 50 | Inhalateur pour l'asthme isolé sur fond blanc (1) 06.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_06.jpg |
| 52 | Inhalateur pour l'asthme isolé sur fond blanc (1) 08.jpg | Adoscam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Inhalateur_pour_l%27asthme_isol%C3%A9_sur_fond_blanc_(1)_08.jpg |
| 65 | MDI actuator from H&T Presspart.jpg | Chad mayoh | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:MDI_actuator_from_H%26T_Presspart.jpg |
| 71 | Novopulmon.jpg | Meda AB | Copyrighted free use | https://commons.wikimedia.org/wiki/File:Novopulmon.jpg |
| 72 | Relvar Ellipta.jpg | Hanabishi | CC0 | https://commons.wikimedia.org/wiki/File:Relvar_Ellipta.jpg |
| 73 | Respimat.JPG | Davis46jam | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Respimat.JPG |
| 74 | Rusted inhaler.jpg | Ashley Van Haeften | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Rusted_inhaler.jpg |
| 76 | Salmeterol diskus.jpg | lexi-comp | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Salmeterol_diskus.jpg |
| 78 | Seretide250.jpg | Ebruchez at English Wikipedia | Public domain | https://commons.wikimedia.org/wiki/File:Seretide250.jpg |
| 79 | Serevent.jpg | No machine-readable author provided. Miosesarma~commonswiki assumed (based on copyright cl | Public domain | https://commons.wikimedia.org/wiki/File:Serevent.jpg |
| 81 | Spiriva.JPG | Армонд | Public domain | https://commons.wikimedia.org/wiki/File:Spiriva.JPG |
| 82 | Spriva Respimat P01.jpg | Fallaner | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Spriva_Respimat_P01.jpg |
| 83 | Spriva Respimat P02.jpg | Fallaner | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Spriva_Respimat_P02.jpg |
| 85 | SyqeAir Inhaler and Cartridge.png | מיכל אלמוג | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:SyqeAir_Inhaler_and_Cartridge.png |
| 89 | Ventoline.JPG | ZngZng | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Ventoline.JPG |

## Dataset composition

- **Train: 1,190 images, 749 body boxes, 391 canister boxes.** 5IPP train 734 (338 body, 402 empty backgrounds); 3 of the 5IPP backgrounds and 5 Commons hard negatives were each repeated twice more (`hn1_`, `hn2_`) after a false-positive scan with the previous model at confidence 0.25 found body false positives on them (16 extra images). Curated Commons positives 49 images (18 unique product photos plus 31 training-only copies `*_rep*` for extra exposure; 13 unique photos have canister labels; 52 body boxes, 42 canister boxes, including two inhalers in `commons_066`). Commons hard negatives 32. CDC boy 149 images: 54 unique canister-labelled frames, made of 31 original frames ×3 copies (93 images) plus 23 new half-second frames ×2 copies (46 images), plus 5 skipped body-only frames ×2 copies (10 images). Synthetic composites 210.
- **Validation: 153 images, 111 body boxes, 18 canister boxes.** 5IPP val 132 + Commons val 10 (7 with canister labels) + CDC boy 11 canister-labelled frames (6 original + 5 new half-second frames, one copy each).
- **Test: 165 images, 91 body boxes, 29 canister boxes.** 5IPP test 134 + Commons test 10 (8 with canister labels) + CDC girl 21 (all canister-labelled).
- **Body-only labels.** 5IPP frames and the 5 skipped CDC boy frames annotate only `inhaler_body`. Their training positives are listed in `canister_ignore.txt` (352 entries: 332 5IPP, 10 CDC boy, 10 Commons body-only copies); the training loss masks `canister_top` on those images instead of treating the unlabeled canister as a negative. 5IPP hard-negative backgrounds keep the canister loss active.
- **Weak canister labels.** Commons canister boxes are hand-curated axis-aligned boxes on product photos. CDC canister boxes are hand-labeled visible canister/top-cap regions on 640x480 video frames. They are weak labels from one labeler, not clinical ground truth. Canister metrics are reported only where test labels include canister boxes: the held-out CDC girl frames (`cdc_girl_test`, 21 images) and the combined `canister_labeled_test` subset (29 images: 8 Commons + 21 CDC).

## Synthetic composites

210 synthetic training images were made by cutting out the pMDI device from six training-split Commons product photos (indices 13, 15, 45, 46, 47, 60), applying rotation, flipping, scaling, and mild hue/brightness changes, and pasting the cutout onto 5IPP hard-negative tabletop backgrounds. No held-out validation or test photo was used as a cutout source. These composites provide canister boxes for products whose real photos lack canister labels; they are not new real-world photos.

## License summary of used Commons images
- CC BY-SA 4.0: 31 images
- Public domain: 13 images
- CC BY 2.0: 11 images
- CC BY-SA 3.0: 9 images
- CC0: 3 images
- CC BY 4.0: 2 images
- Copyrighted free use: 1 images
