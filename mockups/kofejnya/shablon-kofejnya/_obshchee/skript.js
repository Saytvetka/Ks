(function(){
  var d=document;d.documentElement.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els=d.querySelectorAll('.reveal');
  d.querySelectorAll('[data-stagger]').forEach(function(g){[].forEach.call(g.children,function(c,i){c.style.setProperty('--i',i);});});
  var top=d.querySelector('.top');
  if(top){var onScroll=function(){top.classList.toggle('scrolled',window.scrollY>8);};window.addEventListener('scroll',onScroll,{passive:true});onScroll();}
  if(reduce||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in');});}
  else{var io=new IntersectionObserver(function(list){list.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{threshold:.1});els.forEach(function(e){io.observe(e);});}

  window.addEventListener('beforeprint',function(){els.forEach(function(e){e.classList.add('in');});});
  d.querySelectorAll('a.back').forEach(function(a){a.addEventListener('click',function(e){
    var same=false;
    try{same=!!d.referrer&&new URL(d.referrer).origin===location.origin&&d.referrer!==location.href;}catch(err){same=false;}
    if(same&&history.length>1){e.preventDefault();history.back();}
  });});

  var form=d.getElementById('predzakaz');
  if(!form)return;
  var KEY='kofejnya-predzakaz';
  var steps=[].slice.call(form.querySelectorAll('fieldset[data-step]'));
  var marks=[].slice.call(d.querySelectorAll('.steps li'));
  var cur=0;
  function pad(n){return (n<10?'0':'')+n;}
  var now=new Date();
  var today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
  var date=form.elements.date;date.min=today;

  function store(){
    var o={step:cur};
    [].forEach.call(form.elements,function(el){
      if(!el.name)return;
      if(el.type==='radio'){if(el.checked)o[el.name]=el.value;}
      else o[el.name]=el.value;
    });
    try{sessionStorage.setItem(KEY,JSON.stringify(o));}catch(err){/* хранилище недоступно: черновик живёт до закрытия страницы */}
  }
  function restore(){
    var raw=null;
    try{raw=sessionStorage.getItem(KEY);}catch(err){raw=null;}
    if(!raw)return 0;
    var o;try{o=JSON.parse(raw);}catch(err){return 0;}
    [].forEach.call(form.elements,function(el){
      if(!el.name||!(el.name in o))return;
      if(el.type==='radio')el.checked=(el.value===o[el.name]);
      else el.value=o[el.name];
    });
    return Math.max(0,Math.min(steps.length-1,o.step|0));
  }

  function setErr(name,msg){
    var box=d.getElementById('err-'+name);
    var fields=form.querySelectorAll('[name="'+name+'"]');
    fields.forEach(function(f){if(msg)f.setAttribute('aria-invalid','true');else f.removeAttribute('aria-invalid');});
    if(box){box.textContent=msg||'';box.hidden=!msg;}
    return !msg;
  }
  function digits(s){return (s||'').replace(/\D/g,'');}
  function check(i){
    var ok=true,first=null;
    function rule(name,msg){if(!setErr(name,msg)){ok=false;if(!first)first=form.querySelector('[name="'+name+'"]');}}
    if(i===0){
      var w=form.querySelector('input[name="what"]:checked');
      rule('what',w?'':'Выберите, что хотите заказать.');
    }
    if(i===1){
      var v=date.value;
      rule('date',!v?'Укажите дату.':(v<today?'Дата не может быть раньше сегодняшнего дня.':''));
      var t=form.elements.time.value,tm='';
      if(!t)tm='Укажите время.';
      else if(v===today){var n=new Date();if(t<pad(n.getHours())+':'+pad(n.getMinutes()))tm='Это время сегодня уже прошло.';}
      rule('time',tm);
    }
    if(i===2){
      rule('name',form.elements.name.value.trim()?'':'Напишите, как к вам обращаться.');
      var ph=form.elements.phone.value.trim(),ig=form.elements.insta.value.trim().replace(/^@/,'');
      var pm='',im='';
      if(!ph&&!ig)pm='Укажите телефон или ник в Instagram.';
      else{
        if(ph&&digits(ph).length<10)pm='В телефоне должно быть не меньше 10 цифр.';
        if(ig&&!/^[A-Za-z0-9._]{1,30}$/.test(ig))im='Ник: латинские буквы, цифры, точка и подчёркивание.';
      }
      rule('phone',pm);rule('insta',im);
    }
    if(first)first.focus();
    return ok;
  }
  function show(i){
    cur=i;
    steps.forEach(function(s,k){s.hidden=k!==i;});
    marks.forEach(function(m,k){if(k===i)m.setAttribute('aria-current','step');else m.removeAttribute('aria-current');m.classList.toggle('done',k<i);});
    var bar=d.querySelector('.progress span');if(bar)bar.style.width=((i+1)/steps.length*100)+'%';
    steps[i].classList.remove('enter');void steps[i].offsetWidth;steps[i].classList.add('enter');
    d.getElementById('btn-prev').hidden=i===0;
    d.getElementById('btn-next').hidden=i===steps.length-1;
    d.getElementById('btn-send').hidden=i!==steps.length-1;
    store();
  }
  function go(i){show(i);var lg=steps[i].querySelector('legend');if(lg){lg.setAttribute('tabindex','-1');lg.focus();}}

  d.querySelectorAll('.js-only').forEach(function(e){e.hidden=false;});
  form.addEventListener('input',store);
  form.addEventListener('change',store);
  form.addEventListener('submit',function(e){e.preventDefault();});
  d.getElementById('btn-next').addEventListener('click',function(){if(check(cur))go(cur+1);});
  d.getElementById('btn-prev').addEventListener('click',function(){go(cur-1);});
  d.getElementById('btn-send').addEventListener('click',function(){
    for(var i=0;i<steps.length;i++){if(!check(i)){go(i);check(i);return;}}
    try{sessionStorage.removeItem(KEY);}catch(err){/* черновик не удалён: хранилище недоступно, данные не уходят никуда */}
    location.href=form.getAttribute('data-done');
  });
  show(restore());
})();
