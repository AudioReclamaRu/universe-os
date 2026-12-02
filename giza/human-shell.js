/* Human-first shell. Moves original view nodes without changing their IDs, datasets or handlers. */
(() => {
  'use strict';
  const names = {spatial:'3D-карта',relation:'Связи',campaign:'Наблюдения',model:'Модели'};
  function disclosure(id, label, nodes) {
    const box=document.createElement('details'), summary=document.createElement('summary'), inner=document.createElement('div');
    box.id=id;box.className='human-disclosure';
    summary.textContent=label;inner.className='human-disclosure-body';
    box.append(summary,inner);
    for(const node of nodes)if(node)inner.append(node);
    return box;
  }
  function shell() {
    const main=document.querySelector('body > main'), center=document.getElementById('center-col'), nav=center?.querySelector('.layer-tabs');
    if(!main||!center||!nav||document.body.classList.contains('human-shell'))return;
    const siteHeader=document.querySelector('body > header');
    const originalRails=[...main.children].filter(el=>el!==center);
    const metrics=siteHeader?.querySelector('.hdr-kpis'), connection=siteHeader?.querySelector('.hdr-r');
    const headerName=siteHeader?.querySelector('.logo')?.parentElement;
    const headerTechnical=headerName?.lastElementChild;
    const global=disclosure('human-atlas-rails','Об атласе: источники, охват и ограничения',
       [metrics,connection,headerTechnical?.classList.contains('logo')?null:headerTechnical,...originalRails]);
    main.append(global);

    const spatial=document.getElementById('sp-center'), spgrid=spatial?.parentElement;
    if(spatial&&spgrid){
      const rails=[...spgrid.children].filter(el=>el!==spatial);
      spgrid.prepend(spatial);
      const canvas=spatial.querySelector('#spatial-canvas'), help=spatial.querySelector('#giza-camera-help');
      if(canvas&&help){
        help.textContent='Перетащите для вращения или сдвига, кнопки ± меняют масштаб. Клавиатура: стрелки и Home.';
        canvas.after(help);
      }
      const controls=spatial.querySelector('.sp-controls');
      if(controls)spatial.append(disclosure('human-spatial-controls','Настройки 3D и локальные разрезы',[controls]));
      if(rails.length)spgrid.append(disclosure('human-spatial-rails','Точки съёмки, паспорт и источники',rails));
    }

    const campaign=document.getElementById('camp-center'), campGrid=campaign?.parentElement;
    if(campaign&&campGrid){
      const rails=[...campGrid.children].filter(el=>el!==campaign);
      campGrid.prepend(campaign);
      if(rails.length)campGrid.append(disclosure('human-campaign-rails','Кампании, слои и фильтры',rails));
    }

    const graph=document.getElementById('map'), object=document.getElementById('giza-object-detail');
    if(graph&&object&&graph.parentElement===object.parentElement)graph.before(object);
    nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Разделы атласа');
    const tabs=[];
    for(const key of Object.keys(names)){
      const tab=nav.querySelector('.ltab[data-layer="'+key+'"]'), panel=document.getElementById('view-'+key);
      if(!tab||!panel)continue;
      nav.append(tab);tabs.push(tab);
      tab.id='human-tab-'+key;tab.textContent=names[key];
      tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
      panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
    }
    const sync=()=>{for(const t of tabs){const on=t.classList.contains('active');t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;}};
    nav.addEventListener('click',sync);
    nav.addEventListener('keydown',e=>{
      const i=tabs.indexOf(e.target);if(i<0)return;
      if(e.key===' '||e.key==='Enter'){e.preventDefault();e.target.click();return;}
      let n=i;
      if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;
      else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;
      e.preventDefault();tabs[n].click();tabs[n].focus();
    });
    document.body.classList.add('human-shell');
    if(!location.hash&&nav.querySelector('.ltab.active')?.dataset.layer==='relation')nav.querySelector('[data-layer="spatial"]')?.click();
    sync();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',shell,{once:true});else shell();
})();
